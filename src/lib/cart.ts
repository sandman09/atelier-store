import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import { products } from "@/db/schema";

/*
 * The cart is a cookie of product ids and quantities, such as "12.2_5.1".
 * Customers can edit it, so it is parsed strictly, and prices and stock always
 * come straight from the database, never from the cookie or the product cache.
 */

const COOKIE = "cart";
const MAX_LINES = 50;
const MAX_QUANTITY = 999;
const MAX_ID = 2 ** 31 - 1; // Postgres integer

/** Quantities by product id, in the order they were added. */
type Quantities = Map<number, number>;

export function isProductId(value: unknown): value is number {
  return isIntegerUpTo(value, MAX_ID);
}

export function isQuantity(value: unknown): value is number {
  return isIntegerUpTo(value, MAX_QUANTITY);
}

function isIntegerUpTo(value: unknown, max: number) {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= max;
}

export async function readQuantities(): Promise<Quantities> {
  const quantities: Quantities = new Map();
  const value = (await cookies()).get(COOKIE)?.value ?? "";

  for (const entry of value.split("_")) {
    const match = /^(\d{1,10})\.(\d{1,3})$/.exec(entry);
    if (!match) continue;
    const [id, quantity] = [Number(match[1]), Number(match[2])];
    if (!isProductId(id) || !isQuantity(quantity) || quantities.has(id)) {
      continue;
    }
    quantities.set(id, quantity);
    if (quantities.size === MAX_LINES) break;
  }
  return quantities;
}

/** Saves the cart and re-renders the page. Only works in a Server Action. */
export async function writeQuantities(quantities: Quantities) {
  const value = [...quantities]
    .map(([id, quantity]) => `${id}.${quantity}`)
    .join("_");

  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: value ? 60 * 60 * 24 * 30 : 0,
  });
}

export function isCartFull(quantities: Quantities) {
  return quantities.size >= MAX_LINES;
}

/** How many of a product one cart can hold now, or null if it isn't for sale. */
export async function getAvailable(id: number) {
  const [product] = await db
    .select({ stock: products.stock })
    .from(products)
    .where(and(eq(products.id, id), eq(products.isActive, true)));
  return product ? Math.min(product.stock, MAX_QUANTITY) : null;
}

/**
 * The cart at current prices, with quantities limited to current stock.
 * Archived products are left out, and return if they are restored.
 */
export const getCart = cache(async () => {
  // Prerendering a session's shell would cut the query off with an error.
  await connection();

  const quantities = await readQuantities();
  if (quantities.size === 0) return { lines: [], count: 0, subtotalCents: 0 };

  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      detail: products.detail,
      priceCents: products.priceCents,
      stock: products.stock,
      photo: products.photo,
    })
    .from(products)
    .where(
      and(
        inArray(products.id, [...quantities.keys()]),
        eq(products.isActive, true),
      ),
    );
  const byId = new Map(rows.map((row) => [row.id, row]));

  const lines = [...quantities].flatMap(([id, requested]) => {
    const product = byId.get(id);
    if (!product) return [];
    const quantity = Math.min(requested, product.stock);
    return [{ ...product, quantity, reduced: quantity < requested }];
  });

  return {
    lines,
    count: lines.reduce((sum, line) => sum + line.quantity, 0),
    subtotalCents: lines.reduce(
      (sum, line) => sum + line.priceCents * line.quantity,
      0,
    ),
  };
});

export type CartLine = Awaited<ReturnType<typeof getCart>>["lines"][number];
