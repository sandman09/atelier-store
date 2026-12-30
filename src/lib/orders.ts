import "server-only";
import { and, asc, desc, eq, inArray, isNull, lt, notInArray, or, sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import type Stripe from "stripe";
import { db } from "@/db";
import {
  orderItems,
  orders,
  products,
  type ShippingAddress,
} from "@/db/schema";
import type { CartLine } from "./cart";
import { stripe } from "./stripe";

/*
 * An order takes its stock when it is created, before the customer pays, and
 * gives it back if the payment fails or never happens. Payment results are only
 * applied by syncOrder, which asks Stripe. It can run any number of times, and
 * at the same time as itself: each update only matches the statuses it may
 * change. The one payment change a person makes is approveReviewedOrder.
 */

const minute = 60_000;
/** Stripe's minimum is 30 minutes from when it creates the session. */
const CHECKOUT_TIME = 31 * minute;
/** After this, an order without a session was interrupted, not just slow. */
const START_TIME = 2 * minute;

type Order = typeof orders.$inferSelect;

export const paymentLabels: Record<Order["paymentStatus"], string> = {
  pending: "Awaiting payment",
  processing: "Payment processing",
  paid: "Paid",
  failed: "Payment failed",
  canceled: "Canceled",
  review: "Being checked",
};

export function isOrderId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value)
  );
}

function stockChanged() {
  // Not "max", which would show the old stock once more, usually to the buyer.
  // Not updateTag, which fails in route handlers such as the webhook.
  revalidateTag("products", { expire: 0 });
}

/* ---------- Reading ---------- */

export async function getOrders(userId: string) {
  return db
    .select({
      id: orders.id,
      paymentStatus: orders.paymentStatus,
      totalCents: orders.totalCents,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));
}

/** One of the customer's own orders, or null. */
export async function getOrder(id: string, userId: string) {
  if (!isOrderId(id)) return null;
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, id), eq(orders.userId, userId)));
  return order ?? null;
}

/** The customer's open checkout, or null. There is never more than one. */
export async function getPendingOrder(userId: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(and(eq(orders.userId, userId), eq(orders.paymentStatus, "pending")));
  return order ?? null;
}

export async function getOrderItems(orderId: string) {
  return db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId))
    .orderBy(asc(orderItems.productId));
}

/* ---------- Starting ---------- */

/**
 * Creates a pending order and takes its stock, all or nothing. `lines` must
 * come from getCart, never from the browser.
 */
export async function createOrder(userId: string, lines: CartLine[]) {
  const id = crypto.randomUUID();
  const totalCents = lines.reduce(
    (sum, line) => sum + line.priceCents * line.quantity,
    0,
  );
  const expiresAt = new Date(Date.now() + CHECKOUT_TIME);
  // A fixed order, so two checkouts can't each wait for the other's product.
  const byId = lines.toSorted((a, b) => a.id - b.id);

  try {
    await db.batch([
      db.insert(orders).values({
        id,
        userId,
        subtotalCents: totalCents,
        totalCents,
        expiresAt,
      }),
      db.insert(orderItems).values(
        byId.map((line) => ({
          orderId: id,
          productId: line.id,
          name: line.name,
          detail: line.detail,
          unitPriceCents: line.priceCents,
          quantity: line.quantity,
        })),
      ),
      // No `where stock >= n`: matching no rows would not undo the order. The
      // check on the column does.
      ...byId.map((line) =>
        db
          .update(products)
          .set({ stock: sql`${products.stock} - ${line.quantity}` })
          .where(eq(products.id, line.id)),
      ),
    ]);
  } catch (error) {
    const constraint = getConstraint(error);
    if (constraint === "products_stock_check") {
      return { error: "out-of-stock" as const };
    }
    if (constraint === "orders_one_pending_per_user_idx") {
      return { error: "already-pending" as const };
    }
    throw error;
  }

  stockChanged();
  return { id, expiresAt };
}

function getConstraint(error: unknown) {
  for (let e = error; e instanceof Error; e = e.cause) {
    if ("constraint" in e && e.constraint) return e.constraint;
  }
}

/** False if the order stopped waiting for a session in the meantime. */
export async function saveSession(orderId: string, sessionId: string) {
  const saved = await db
    .update(orders)
    .set({ stripeCheckoutSessionId: sessionId })
    .where(
      and(
        eq(orders.id, orderId),
        eq(orders.paymentStatus, "pending"),
        or(
          isNull(orders.stripeCheckoutSessionId),
          eq(orders.stripeCheckoutSessionId, sessionId),
        ),
      ),
    )
    .returning({ id: orders.id });
  return saved.length > 0;
}

export function wasInterrupted(order: Order) {
  return (
    !order.stripeCheckoutSessionId &&
    order.createdAt.getTime() < Date.now() - START_TIME
  );
}

/* ---------- Finishing ---------- */

/**
 * Ends an unpaid order and returns its stock in one statement, so it can only
 * happen once. Call it only when the customer can no longer pay.
 */
async function release(
  orderId: string,
  status: "failed" | "canceled",
  onlyWithoutSession = false,
) {
  const { rows } = await db.execute(sql`
    with released as (
      update orders
      set payment_status = ${status}::payment_status, stock_returned_at = now(),
        updated_at = now()
      where id = ${orderId}
        and payment_status in ('pending', 'processing')
        and (not ${onlyWithoutSession}::boolean or stripe_checkout_session_id is null)
      returning id
    )
    update products
    set stock = products.stock + order_items.quantity, updated_at = now()
    from order_items
    join released on released.id = order_items.order_id
    where products.id = order_items.product_id
    returning products.id
  `);
  if (rows.length > 0) stockChanged();
}

/** Ends an order whose payment page was never given to the customer. */
export function releaseUnstarted(orderId: string) {
  return release(orderId, "canceled", true);
}

/** Brings the order up to date with its Checkout Session, and returns that. */
export async function syncOrder(sessionId: string) {
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["payment_intent"],
  });
  const orderId = session.metadata?.order_id;
  // Not one of ours.
  if (!isOrderId(orderId)) return session;

  if (session.status === "expired") {
    await release(orderId, "canceled");
  } else if (session.status === "complete") {
    if (session.payment_status !== "unpaid") {
      await markPaid(orderId, session);
    } else if (hasFailed(session)) {
      await release(orderId, "failed");
    } else {
      await db
        .update(orders)
        .set({ paymentStatus: "processing" })
        .where(and(eq(orders.id, orderId), eq(orders.paymentStatus, "pending")));
    }
  }
  return session;
}

/** Whether a completed session's delayed payment has fallen through. */
function hasFailed({ payment_intent: payment }: Stripe.Checkout.Session) {
  return (
    typeof payment === "object" &&
    (payment?.status === "requires_payment_method" ||
      payment?.status === "canceled")
  );
}

async function markPaid(orderId: string, session: Stripe.Checkout.Session) {
  const payment = session.payment_intent;
  const paymentIntentId = typeof payment === "string" ? payment : payment?.id;
  const shipping = session.collected_information?.shipping_details;
  const details = {
    stripeCheckoutSessionId: session.id,
    stripePaymentIntentId: paymentIntentId,
    shippingName: shipping?.name,
    shippingAddress: shipping && toAddress(shipping.address),
  };

  if (paymentIntentId && session.currency === "eur") {
    const paid = await db
      .update(orders)
      .set({ ...details, paymentStatus: "paid", paidAt: new Date() })
      .where(
        and(
          eq(orders.id, orderId),
          inArray(orders.paymentStatus, ["pending", "processing"]),
          eq(orders.totalCents, session.amount_total ?? -1),
        ),
      )
      .returning({ id: orders.id });
    if (paid.length > 0) return;
  }

  // Already recorded, or money we can't match to what was ordered.
  const review = await db
    .update(orders)
    .set({ ...details, paymentStatus: "review" })
    .where(
      and(
        eq(orders.id, orderId),
        notInArray(orders.paymentStatus, ["paid", "review"]),
      ),
    )
    .returning({ id: orders.id });
  if (review.length > 0) {
    console.error(`Order ${orderId} needs review: payment ${paymentIntentId}`);
  }
}

function toAddress(address: Stripe.Address): ShippingAddress {
  return {
    line1: address.line1,
    line2: address.line2,
    city: address.city,
    state: address.state,
    postalCode: address.postal_code,
    country: address.country,
  };
}

/**
 * Accepts the payment of an order in review, so it can be shipped. Takes the
 * order's stock again if it was returned. Call it only for an admin.
 *
 * One statement, so it happens completely or not at all. `for update` makes a
 * second approval wait for the first and then find nothing in review. There is
 * no condition on stock or payment details: the table checks undo everything.
 */
export async function approveReviewedOrder(orderId: string): Promise<{
  error?: "not-in-review" | "out-of-stock" | "missing-payment-details";
}> {
  let rows;
  try {
    // The cart counts as cleared, or an old return link could now empty a
    // newer one.
    ({ rows } = await db.execute<{ took_stock: boolean }>(sql`
      with reviewed as (
        select id, stock_returned_at is not null as needs_stock
        from orders
        where id = ${orderId} and payment_status = 'review'
        for update
      ), approved as (
        update orders
        set payment_status = 'paid', paid_at = now(), stock_returned_at = null,
          cart_cleared_at = coalesce(orders.cart_cleared_at, now()),
          updated_at = now()
        from reviewed
        where orders.id = reviewed.id
        returning orders.id, reviewed.needs_stock
      ), taken as (
        update products
        set stock = products.stock - order_items.quantity, updated_at = now()
        from order_items
        join approved on approved.id = order_items.order_id
        where products.id = order_items.product_id and approved.needs_stock
      )
      select needs_stock as took_stock from approved
    `));
  } catch (error) {
    const constraint = getConstraint(error);
    if (constraint === "products_stock_check") return { error: "out-of-stock" };
    if (constraint === "orders_paid_check") {
      return { error: "missing-payment-details" };
    }
    throw error;
  }

  if (rows.length === 0) return { error: "not-in-review" };
  if (rows[0].took_stock) stockChanged();
  return {};
}

/** True for one caller only, once the order is paid or processing. */
export async function claimCartClearing(orderId: string) {
  const claimed = await db
    .update(orders)
    .set({ cartClearedAt: new Date() })
    .where(
      and(
        eq(orders.id, orderId),
        inArray(orders.paymentStatus, ["paid", "processing"]),
        isNull(orders.cartClearedAt),
      ),
    )
    .returning({ id: orders.id });
  return claimed.length > 0;
}

/** Catches up on orders whose webhook never arrived. */
export async function syncOverdueOrders() {
  const now = Date.now();
  const overdue = await db
    .select({ id: orders.id, sessionId: orders.stripeCheckoutSessionId })
    .from(orders)
    .where(
      or(
        and(
          eq(orders.paymentStatus, "pending"),
          lt(orders.expiresAt, new Date(now)),
        ),
        and(
          eq(orders.paymentStatus, "processing"),
          lt(orders.updatedAt, new Date(now - 24 * 60 * minute)),
        ),
      ),
    )
    .orderBy(asc(orders.expiresAt))
    .limit(100);

  let failed = 0;
  for (const { id, sessionId } of overdue) {
    try {
      if (sessionId) await syncOrder(sessionId);
      else await releaseUnstarted(id);
    } catch (error) {
      failed++;
      console.error(`Could not sync order ${id}`, error);
    }
  }
  return { checked: overdue.length, failed };
}
