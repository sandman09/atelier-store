"use server";

import { and, eq, isNotNull, isNull, sql, type SQL } from "drizzle-orm";
import { refresh } from "next/cache";
import { db } from "@/db";
import { orders } from "@/db/schema";
import {
  CARRIER_MAX,
  NOTE_MAX,
  TRACKING_NUMBER_MAX,
} from "./admin-order-limits";
import { approveReviewedOrder, isOrderId } from "./orders";
import { requireAdmin } from "./session";

/*
 * Anyone can call these with any arguments, so each one checks for an admin
 * first, outside any try, and then its arguments. None may set paymentStatus
 * itself: every change to it is in orders.ts.
 */

type AdminResult = { error?: string };

const changed: AdminResult = {
  error: "This order has changed, so nothing was saved. Check it and try again.",
};
const invalid: AdminResult = { error: "This order can’t be found." };

const approvalErrors = {
  "not-in-review": changed.error,
  "out-of-stock":
    "There isn’t enough stock to approve this order, so nothing was changed.",
  "missing-payment-details":
    "This order has no Stripe payment recorded, so it can’t be approved.",
};

/** Accepts the payment of an order in review, so that it can be shipped. */
export async function approveOrder(orderId: string): Promise<AdminResult> {
  await requireAdmin(returnPath(orderId));
  if (!isOrderId(orderId)) return invalid;

  let result;
  try {
    result = await approveReviewedOrder(orderId);
  } catch (error) {
    console.error(`Could not approve order ${orderId}`, error);
    // The connection can also fail after the change was made.
    return {
      error: "Something went wrong. Reload the page to see what was saved.",
    };
  }
  // Also when nothing matched, to show the order as it is now.
  refresh();
  return result.error ? { error: approvalErrors[result.error] } : {};
}

/** Records that a paid order has been sent. Tracking details are optional. */
export async function markShipped(
  orderId: string,
  carrier: string,
  trackingNumber: string,
): Promise<AdminResult> {
  await requireAdmin(returnPath(orderId));
  if (!isOrderId(orderId)) return invalid;
  const tracking = readTracking(carrier, trackingNumber);
  if ("error" in tracking) return tracking;

  return update(
    orderId,
    { ...tracking, shippedAt: new Date() },
    and(eq(orders.paymentStatus, "paid"), isNull(orders.shippedAt)),
  );
}

/** Corrects the tracking details of an order already marked as shipped. */
export async function updateTracking(
  orderId: string,
  carrier: string,
  trackingNumber: string,
): Promise<AdminResult> {
  await requireAdmin(returnPath(orderId));
  if (!isOrderId(orderId)) return invalid;
  const tracking = readTracking(carrier, trackingNumber);
  if ("error" in tracking) return tracking;

  return update(orderId, tracking, isNotNull(orders.shippedAt));
}

/** Puts an order marked by mistake back to "to ship", without tracking. */
export async function undoShipment(orderId: string): Promise<AdminResult> {
  await requireAdmin(returnPath(orderId));
  if (!isOrderId(orderId)) return invalid;

  return update(
    orderId,
    { shippedAt: null, carrier: null, trackingNumber: null },
    isNotNull(orders.shippedAt),
  );
}

/** Saves the private note; an empty one removes it. */
export async function saveAdminNote(
  orderId: string,
  note: string,
): Promise<AdminResult> {
  await requireAdmin(returnPath(orderId));
  if (!isOrderId(orderId)) return invalid;
  if (typeof note !== "string") return { error: "Enter a valid note." };
  const text = note.replace(/\r\n?/g, "\n").trim();
  if (text.length > NOTE_MAX) {
    return { error: `Keep the note to ${NOTE_MAX} characters.` };
  }
  // Postgres can't store this character.
  if (text.includes("\0")) return { error: "Enter a valid note." };

  return update(orderId, { adminNote: text || null });
}

function returnPath(orderId: unknown) {
  return isOrderId(orderId) ? `/admin/orders/${orderId}` : "/admin/orders";
}

function readTracking(carrier: unknown, trackingNumber: unknown) {
  if (typeof carrier !== "string" || typeof trackingNumber !== "string") {
    return { error: "Enter valid tracking details." };
  }
  const values = {
    carrier: carrier.trim(),
    trackingNumber: trackingNumber.trim(),
  };
  if (values.carrier.length > CARRIER_MAX) {
    return { error: `Keep the carrier to ${CARRIER_MAX} characters.` };
  }
  if (values.trackingNumber.length > TRACKING_NUMBER_MAX) {
    return {
      error: `Keep the tracking number to ${TRACKING_NUMBER_MAX} characters.`,
    };
  }
  if (/\p{Cc}/u.test(values.carrier + values.trackingNumber)) {
    return { error: "Enter the tracking details as plain text." };
  }
  return {
    carrier: values.carrier || null,
    trackingNumber: values.trackingNumber || null,
  };
}

/** The condition is part of the update, so a stale page can't overrule it. */
async function update(
  orderId: string,
  values: Partial<
    Pick<
      typeof orders.$inferSelect,
      "shippedAt" | "carrier" | "trackingNumber" | "adminNote"
    >
  >,
  condition?: SQL,
): Promise<AdminResult> {
  let saved;
  try {
    saved = await db
      .update(orders)
      .set({
        ...values,
        // Left as it was: syncOverdueOrders reads it as the time of the last
        // payment change, and a note must not put off that check.
        updatedAt: sql`${orders.updatedAt}`,
      })
      .where(and(eq(orders.id, orderId), condition))
      .returning({ id: orders.id });
  } catch (error) {
    console.error(`Could not update order ${orderId}`, error);
    return { error: "This couldn’t be saved. Please try again." };
  }
  // Also when nothing matched, to show the order as it is now.
  refresh();
  return saved.length > 0 ? {} : changed;
}
