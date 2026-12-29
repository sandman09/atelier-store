"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getCart, type CartLine } from "./cart";
import {
  createOrder,
  getPendingOrder,
  releaseUnstarted,
  saveSession,
  syncOrder,
  wasInterrupted,
} from "./orders";
import { requireUser } from "./session";
import { stripe } from "./stripe";

type CheckoutResult = { error?: string };
/** Where to send the customer, or why they can't go. */
type Next = { url: string } | { error: string };

/** Stripe refuses smaller card payments in euros. */
const MIN_TOTAL_CENTS = 50;

const failed = "We couldn’t reach the payment page. Please try again.";
const starting = "Your checkout is still starting. Please try again shortly.";

/**
 * Holds the cart's items and sends the customer to pay at Stripe. The subtotal
 * they saw is only compared with ours, to catch changes; it is never charged.
 */
export async function startCheckout(
  seenSubtotalCents: number,
): Promise<CheckoutResult> {
  const user = await requireUser("/bag");

  let next: Next;
  try {
    next =
      (await openPending(user.id)) ??
      (await openNew(user.id, user.email, seenSubtotalCents));
  } catch (error) {
    console.error("Could not start a checkout", error);
    next = { error: failed };
  }
  return follow(next);
}

/** Returns to the payment page of the open checkout. */
export async function continueCheckout(): Promise<CheckoutResult> {
  const user = await requireUser("/bag");

  let next: Next;
  try {
    next = (await openPending(user.id)) ?? {
      error: "That checkout has ended. Please start again.",
    };
  } catch (error) {
    console.error("Could not continue a checkout", error);
    next = { error: failed };
  }
  return follow(next);
}

/** Ends the open checkout and returns its items to stock. */
export async function cancelCheckout(): Promise<CheckoutResult> {
  const user = await requireUser("/bag");

  let next: Next | undefined;
  try {
    const order = await getPendingOrder(user.id);
    if (order?.stripeCheckoutSessionId) {
      const id = order.stripeCheckoutSessionId;
      // Refused if it has just been paid or has expired; syncing finds out.
      await stripe.checkout.sessions.expire(id).catch(() => {});
      const session = await syncOrder(id);
      if (session.status === "complete") next = { url: returnPath(order.id) };
      if (session.status === "open") {
        next = { error: "We couldn’t cancel your checkout. Please try again." };
      }
    } else if (order) {
      if (wasInterrupted(order)) await releaseUnstarted(order.id);
      else next = { error: starting };
    }
  } catch (error) {
    console.error("Could not cancel a checkout", error);
    next = { error: "We couldn’t cancel your checkout. Please try again." };
  }
  if (next) return follow(next);
  refresh();
  return {};
}

/** Must be called outside try, because redirect works by throwing. */
function follow(next: Next): CheckoutResult {
  if ("url" in next) redirect(next.url);
  // The bag may have changed, so show it as it is now.
  refresh();
  return next;
}

function returnPath(orderId: string) {
  return `/checkout/return?order=${orderId}`;
}

/** The customer's open checkout, or null if there is none left to finish. */
async function openPending(userId: string): Promise<Next | null> {
  const order = await getPendingOrder(userId);
  if (!order) return null;

  if (!order.stripeCheckoutSessionId) {
    if (!wasInterrupted(order)) return { error: starting };
    await releaseUnstarted(order.id);
    return null;
  }

  const session = await syncOrder(order.stripeCheckoutSessionId);
  if (session.status === "complete") return { url: returnPath(order.id) };
  return session.status === "open" && session.url ? { url: session.url } : null;
}

async function openNew(
  userId: string,
  email: string,
  seenSubtotalCents: number,
): Promise<Next> {
  const cart = await getCart();
  const lines = cart.lines.filter((line) => line.quantity > 0);

  if (cart.subtotalCents !== seenSubtotalCents || lines.length === 0) {
    return { error: "Your bag has changed. Please review it and try again." };
  }
  if (cart.subtotalCents < MIN_TOTAL_CENTS) {
    return { error: "This order is too small to pay for online." };
  }

  const order = await createOrder(userId, lines);
  if (order.error === "out-of-stock") {
    return { error: "Something in your bag has just sold. Please review it." };
  }
  if (order.error === "already-pending") return { error: starting };

  try {
    const session = await createSession(order, email, lines);
    if (session.url && (await saveSession(order.id, session.id))) {
      return { url: session.url };
    }
    await stripe.checkout.sessions.expire(session.id);
  } catch (error) {
    console.error(`Could not open a payment page for order ${order.id}`, error);
  }
  // Nobody has the page's address, so it can't be paid.
  await releaseUnstarted(order.id);
  return { error: failed };
}

function createSession(
  order: { id: string; expiresAt: Date },
  email: string,
  lines: CartLine[],
) {
  // Not the request's Host header, which the browser controls.
  const site = process.env.BETTER_AUTH_URL;

  return stripe.checkout.sessions.create(
    {
      mode: "payment",
      line_items: lines.map((line) => ({
        quantity: line.quantity,
        price_data: {
          currency: "eur",
          unit_amount: line.priceCents,
          product_data: {
            name: line.name,
            description: line.detail || undefined,
            images: [line.photo.src],
          },
        },
      })),
      customer_email: email,
      client_reference_id: order.id,
      metadata: { order_id: order.id },
      payment_intent_data: { metadata: { order_id: order.id } },
      integration_identifier: "atelier_store_bag_qhzvmtkw",
      shipping_address_collection: { allowed_countries: ["PT"] },
      // Charge exactly the euro total on the order.
      adaptive_pricing: { enabled: false },
      expires_at: Math.floor(order.expiresAt.getTime() / 1000),
      success_url: new URL(returnPath(order.id), site).href,
      cancel_url: new URL("/bag", site).href,
    },
    { idempotencyKey: order.id },
  );
}
