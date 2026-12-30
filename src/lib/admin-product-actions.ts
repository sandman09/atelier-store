"use server";

import { eq, sql } from "drizzle-orm";
import { refresh, updateTag } from "next/cache";
import { db } from "@/db";
import { products } from "@/db/schema";
import { isProductId } from "./cart";
import {
  keepFraming,
  MAX_STOCK_CHANGE,
  parseNewProduct,
  parseProduct,
  type FieldErrors,
} from "./product-input";
import { requireAdmin } from "./session";

/*
 * Each action checks the role first, outside any try, because requireAdmin
 * works by throwing. Only adjustStock may write stock, and only relative to
 * what it is: checkouts change it at any moment.
 */

type SaveResult = {
  /** The saved product. */
  id?: number;
  errors?: FieldErrors;
  /** A problem with no field of its own. */
  error?: string;
};

const notSaved = "The product couldn’t be saved. Please try again.";
const missing = "This product no longer exists.";

export async function createProduct(data: FormData): Promise<SaveResult> {
  await requireAdmin("/admin/products/new");

  const { errors, values } = parseNewProduct(data);
  if (Object.keys(errors).length > 0) return { errors };

  let id: number;
  try {
    const [created] = await db
      .insert(products)
      .values(values)
      .returning({ id: products.id });
    id = created.id;
  } catch (error) {
    return explain(error, values.slug);
  }
  updateTag("products");
  return { id };
}

export async function updateProduct(
  id: number,
  data: FormData,
): Promise<SaveResult> {
  await requireAdmin("/admin/products");
  if (!isProductId(id)) return { error: missing };

  const { errors, values } = parseProduct(data);
  if (Object.keys(errors).length > 0) return { errors };

  try {
    const [stored] = await db
      .select({ photo: products.photo, views: products.views })
      .from(products)
      .where(eq(products.id, id));
    if (!stored) return { error: missing };

    const [photo] = keepFraming([values.photo], [stored.photo]);
    await db
      .update(products)
      .set({ ...values, photo, views: keepFraming(values.views, stored.views) })
      .where(eq(products.id, id));
  } catch (error) {
    return explain(error);
  }
  updateTag("products");
  return { id };
}

/** Takes a product out of the store. Orders that contain it are unaffected. */
export async function archiveProduct(id: number) {
  await requireAdmin("/admin/products");
  return setActive(id, false);
}

export async function restoreProduct(id: number) {
  await requireAdmin("/admin/products");
  return setActive(id, true);
}

async function setActive(
  id: number,
  isActive: boolean,
): Promise<{ error?: string }> {
  if (!isProductId(id)) return { error: missing };

  try {
    const changed = await db
      .update(products)
      .set({ isActive })
      .where(eq(products.id, id))
      .returning({ id: products.id });
    if (changed.length === 0) return { error: missing };
  } catch (error) {
    console.error(`Could not change the status of product ${id}`, error);
    return { error: "The status couldn’t be changed. Please try again." };
  }
  updateTag("products");
  return {};
}

type StockResult = {
  /** Nothing changed, because of the number of units. */
  amountError?: string;
  /** Nothing changed, for another reason. */
  error?: string;
  /** No clear answer from the database: it may have changed or not. */
  unknown?: boolean;
};

/**
 * Adds units to a product's stock, or removes them if `change` is negative.
 * Running it twice changes the stock twice.
 */
export async function adjustStock(
  id: number,
  change: number,
): Promise<StockResult> {
  await requireAdmin("/admin/products");
  if (!isProductId(id)) return { error: missing };
  if (
    !Number.isInteger(change) ||
    change === 0 ||
    Math.abs(change) > MAX_STOCK_CHANGE
  ) {
    return {
      amountError: `Enter a whole number from 1 to ${MAX_STOCK_CHANGE}.`,
    };
  }

  try {
    const changed = await db
      .update(products)
      .set({ stock: sql`${products.stock} + ${change}` })
      .where(eq(products.id, id))
      .returning({ stock: products.stock });
    if (changed.length === 0) return { error: missing };
  } catch (error) {
    for (let e = error; e instanceof Error; e = e.cause) {
      if ("constraint" in e && e.constraint === "products_stock_check") {
        // Show how many are left; it can be fewer than when the page loaded.
        refresh();
        return {
          amountError:
            "There aren’t that many available to sell, so nothing was removed.",
        };
      }
      // numeric_value_out_of_range
      if ("code" in e && e.code === "22003") {
        return {
          amountError:
            "That would be more stock than can be recorded, so nothing was added.",
        };
      }
    }
    console.error(`Could not change the stock of product ${id}`, error);
    return { unknown: true };
  }
  updateTag("products");
  return {};
}

/** Turns a refused write into a message, on its field where there is one. */
function explain(error: unknown, slug?: string): SaveResult {
  for (let e = error; e instanceof Error; e = e.cause) {
    if (!("constraint" in e)) continue;
    if (e.constraint === "products_slug_unique") {
      return {
        errors: { slug: `Another product already uses “${slug}”. Enter a different one.` },
      };
    }
    if (e.constraint === "products_category_id_categories_id_fk") {
      return { errors: { categoryId: "Choose a category." } };
    }
  }
  console.error("Could not save a product", error);
  return { error: notSaved };
}
