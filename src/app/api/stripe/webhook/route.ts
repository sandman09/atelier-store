import type Stripe from "stripe";
import { syncOrder } from "@/lib/orders";
import { stripe } from "@/lib/stripe";

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set.");
    return new Response("Not configured", { status: 500 });
  }

  let event: Stripe.Event;
  try {
    // The signature covers the exact bytes, so the body can't be parsed first.
    event = stripe.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired":
      // Only a prompt to look: events can repeat or arrive out of order.
      try {
        await syncOrder(event.data.object.id);
      } catch (error) {
        console.error(`Could not handle Stripe event ${event.id}`, error);
        // Stripe tries again later.
        return new Response("Could not update the order", { status: 500 });
      }
  }
  return new Response("OK");
}
