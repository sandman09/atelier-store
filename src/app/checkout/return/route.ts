import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { readQuantities, writeQuantities } from "@/lib/cart";
import {
  claimCartClearing,
  getOrder,
  getOrderItems,
  isOrderId,
  syncOrder,
} from "@/lib/orders";
import { requireUser } from "@/lib/session";

/**
 * Where Stripe sends customers after paying. Coming here proves nothing, so the
 * result is read from Stripe. The webhook does the same if they never arrive.
 */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("order");
  if (!isOrderId(id)) redirect("/account");

  const user = await requireUser(`/checkout/return?order=${id}`);
  const order = await getOrder(id, user.id);
  if (!order) redirect("/account");

  let unpaid = false;
  if (order.stripeCheckoutSessionId) {
    try {
      const session = await syncOrder(order.stripeCheckoutSessionId);
      unpaid = session.status === "open";
    } catch (error) {
      console.error(`Could not sync order ${id} on return`, error);
    }
  }
  if (unpaid) redirect("/bag");

  // A route handler can write cookies; the order page can't.
  if (await claimCartClearing(id)) {
    const quantities = await readQuantities();
    for (const item of await getOrderItems(id)) {
      quantities.delete(item.productId);
    }
    await writeQuantities(quantities);
  }
  redirect(`/account/orders/${id}`);
}
