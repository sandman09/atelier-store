import "server-only";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { orders, user } from "@/db/schema";
import { getOrderItems, isOrderId, paymentLabels } from "./orders";
import { requireAdmin } from "./session";

/*
 * Reads any customer's orders, so every function here checks for an admin
 * itself. Nothing is cached.
 */

type Order = typeof orders.$inferSelect;

const PAGE_SIZE = 25;
/** Keeps a made-up page number from asking for an absurd offset. */
const MAX_PAGE = 10_000;

const filters = {
  all: undefined,
  "to-ship": and(eq(orders.paymentStatus, "paid"), isNull(orders.shippedAt)),
  review: eq(orders.paymentStatus, "review"),
};

export type OrderFilter = keyof typeof filters;

type SearchParam = string | string[] | undefined;

/** Reads the list's search params; anything invalid becomes the default. */
export function parseOrderList(params: {
  show?: SearchParam;
  page?: SearchParam;
}): { filter: OrderFilter; page: number } {
  const { show, page } = params;
  const number =
    typeof page === "string" && /^\d{1,5}$/.test(page) ? Number(page) : 1;
  return {
    filter: show === "to-ship" || show === "review" ? show : "all",
    page: Math.min(Math.max(number, 1), MAX_PAGE),
  };
}

export function orderListPath(filter: OrderFilter, page = 1) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("show", filter);
  if (page > 1) params.set("page", String(page));
  return params.size > 0 ? `/admin/orders?${params}` : "/admin/orders";
}

/** One page of orders, newest first. */
export async function getAdminOrders(filter: OrderFilter, page: number) {
  await requireAdmin(orderListPath(filter, page));

  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      createdAt: orders.createdAt,
      customerName: user.name,
      totalCents: orders.totalCents,
      paymentStatus: orders.paymentStatus,
      shippedAt: orders.shippedAt,
    })
    .from(orders)
    .innerJoin(user, eq(user.id, orders.userId))
    .where(filters[filter])
    // The number settles ties, so pages can't repeat or miss an order.
    .orderBy(desc(orders.createdAt), desc(orders.orderNumber))
    // One more than shown, to know whether there is a next page.
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);

  return {
    orders: rows.slice(0, PAGE_SIZE),
    hasNext: rows.length > PAGE_SIZE && page < MAX_PAGE,
  };
}

/** Any order with its items and customer, or null. */
export async function getAdminOrder(id: string) {
  const valid = isOrderId(id);
  await requireAdmin(valid ? `/admin/orders/${id}` : "/admin/orders");
  if (!valid) return null;

  const [[row], items] = await Promise.all([
    db
      .select({ order: orders, name: user.name, email: user.email })
      .from(orders)
      .innerJoin(user, eq(user.id, orders.userId))
      .where(eq(orders.id, id)),
    getOrderItems(id),
  ]);
  if (!row) return null;
  return {
    order: row.order,
    customer: { name: row.name, email: row.email },
    items,
  };
}

export const adminPaymentLabels: typeof paymentLabels = {
  ...paymentLabels,
  // Customers read "Being checked"; here someone has to act on it.
  review: "Needs review",
};

export function getShippingLabel({
  paymentStatus,
  shippedAt,
}: Pick<Order, "paymentStatus" | "shippedAt">) {
  if (shippedAt) return "Shipped";
  switch (paymentStatus) {
    case "paid":
      return "To ship";
    case "review":
      return "Do not ship";
    case "pending":
    case "processing":
      return "Not paid yet";
    default:
      return "Nothing to ship";
  }
}

/** Where to see an order's payment at Stripe, or null if it has none. */
export function getStripePaymentUrl(
  order: Pick<Order, "stripeCheckoutSessionId" | "stripePaymentIntentId">,
) {
  if (!order.stripePaymentIntentId) return null;
  // Session ids name the mode they were made in, so this needs no key and
  // stays right for test orders after the store goes live.
  const test = order.stripeCheckoutSessionId?.startsWith("cs_test_");
  return `https://dashboard.stripe.com/${test ? "test/" : ""}payments/${encodeURIComponent(order.stripePaymentIntentId)}`;
}
