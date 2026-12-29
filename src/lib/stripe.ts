import "server-only";
import Stripe from "stripe";

const key = process.env.STRIPE_SECRET_KEY;
if (!key) {
  throw new Error("STRIPE_SECRET_KEY is not set. Add it to .env.local.");
}

export const stripe = new Stripe(key, {
  timeout: 20_000,
  maxNetworkRetries: 2,
});
