import "server-only";
import { and, asc, eq, max, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, orderItems, orders, products } from "@/db/schema";
import { requireAdmin } from "./session";

/*
 * Products as the owner sees them: archived ones included, and never cached.
 * The storefront reads through catalog.ts.
 */

export const productStatuses = ["all", "active", "archived"] as const;
export type ProductStatus = (typeof productStatuses)[number];

export async function getAdminProducts(query: string, status: ProductStatus) {
  await requireAdmin("/admin/products");

  return db
    .select({
      id: products.id,
      name: products.name,
      category: categories.name,
      priceCents: products.priceCents,
      stock: products.stock,
      isActive: products.isActive,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(
      and(
        query
          ? sql`strpos(lower(${products.name}), lower(${query})) > 0`
          : undefined,
        status === "all"
          ? undefined
          : eq(products.isActive, status === "active"),
      ),
    )
    .orderBy(asc(products.name), asc(products.id));
}

/**
 * One product for the edit form, or null. Stock is left out on purpose: saving
 * it with the form would undo sales made in the meantime.
 */
export async function getAdminProduct(id: number) {
  await requireAdmin(`/admin/products/${id}`);

  const [product] = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      detail: products.detail,
      description: products.description,
      categoryId: products.categoryId,
      priceCents: products.priceCents,
      isActive: products.isActive,
      isNew: products.isNew,
      homeSection: products.homeSection,
      sortOrder: products.sortOrder,
      photo: products.photo,
      views: products.views,
      features: products.features,
    })
    .from(products)
    .where(eq(products.id, id));
  return product ?? null;
}

export type AdminProduct = NonNullable<
  Awaited<ReturnType<typeof getAdminProduct>>
>;

/**
 * A product's stock and the units of it in unfinished orders, or null. Those
 * units already left the stock, so don't subtract them from it.
 */
export async function getProductStock(id: number) {
  await requireAdmin(`/admin/products/${id}`);

  const units = (condition: SQL) =>
    sql<number>`coalesce(sum(${orderItems.quantity}) filter (where ${condition}), 0)::integer`;

  const [stock] = await db
    .select({
      available: products.stock,
      /** Comes back if the payment doesn't go through. */
      held: units(sql`${orders.paymentStatus} in ('pending', 'processing')`),
      unshipped: units(
        sql`${orders.paymentStatus} = 'paid' and ${orders.shippedAt} is null`,
      ),
      /** Counted apart: these orders may have returned their stock. */
      inReview: units(sql`${orders.paymentStatus} = 'review'`),
    })
    .from(products)
    .leftJoin(orderItems, eq(orderItems.productId, products.id))
    .leftJoin(orders, eq(orders.id, orderItems.orderId))
    .where(eq(products.id, id))
    .groupBy(products.id);
  return stock ?? null;
}

export async function getCategories() {
  await requireAdmin("/admin/products");

  return db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .orderBy(asc(categories.name));
}

/** Puts a new product after all others. */
export async function getNextSortOrder() {
  await requireAdmin("/admin/products");

  const [row] = await db
    .select({ last: max(products.sortOrder) })
    .from(products);
  return (row?.last ?? 0) + 1;
}
