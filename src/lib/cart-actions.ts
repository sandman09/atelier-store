"use server";

import { refresh } from "next/cache";
import {
  getAvailable,
  isCartFull,
  isProductId,
  isQuantity,
  readQuantities,
  writeQuantities,
} from "./cart";

/*
 * Anyone can call these with any arguments, so each one checks them. They need
 * no session: a request can only change the cart in its own cookie.
 */

type CartResult = { error?: string };

const unavailable = "This product is no longer available.";

/** Adds one of a product. */
export async function addToCart(id: number): Promise<CartResult> {
  if (!isProductId(id)) return { error: unavailable };

  const [quantities, available] = await Promise.all([
    readQuantities(),
    getAvailable(id),
  ]);
  if (available === null) return { error: unavailable };
  if (available === 0) {
    // The page was opened before it sold out, so show it as it is now.
    refresh();
    return { error: "Sold out" };
  }

  const current = quantities.get(id) ?? 0;
  if (current >= available) {
    return {
      error:
        available === 1
          ? "You already have the last one in your bag."
          : `You already have all ${available} available in your bag.`,
    };
  }
  if (current === 0 && isCartFull(quantities)) {
    return { error: "Your bag is full. Remove something to add this." };
  }

  await writeQuantities(quantities.set(id, current + 1));
  return {};
}

/** Sets the quantity of a product already in the cart, up to its stock. */
export async function setCartQuantity(
  id: number,
  quantity: number,
): Promise<CartResult> {
  if (!isProductId(id) || !isQuantity(quantity)) {
    return { error: "Choose a valid quantity." };
  }

  const [quantities, available] = await Promise.all([
    readQuantities(),
    getAvailable(id),
  ]);

  // Removed in another tab: write anyway, so this page catches up.
  if (!quantities.has(id)) {
    await writeQuantities(quantities);
    return {};
  }
  if (available === null) {
    quantities.delete(id);
    await writeQuantities(quantities);
    return { error: unavailable };
  }

  // A sold-out line keeps its quantity, in case the product comes back.
  if (available > 0) quantities.set(id, Math.min(quantity, available));
  await writeQuantities(quantities);
  return quantity > available && available > 0
    ? { error: `Quantity set to ${available}, all we have.` }
    : {};
}

export async function removeFromCart(id: number): Promise<CartResult> {
  const quantities = await readQuantities();
  quantities.delete(id);
  await writeQuantities(quantities);
  return {};
}
