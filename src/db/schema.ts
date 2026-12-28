import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { Photo } from "../lib/product";

// Better Auth's tables, generated from src/lib/auth.ts.
export * from "./auth-schema";

export const categories = pgTable("categories", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  slug: text().notNull().unique(),
  name: text().notNull(),
});

/** The hand-picked product rows on the homepage. */
export const homeSection = pgEnum("home_section", [
  "new_in",
  "leather",
  "menswear",
]);

export const products = pgTable(
  "products",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    slug: text().notNull().unique(),
    name: text().notNull(),
    detail: text().notNull(),
    description: text().notNull(),
    /** Euro cents. */
    priceCents: integer("price_cents").notNull(),
    /** Units available; 0 is sold out. */
    stock: integer().notNull().default(0),
    isNew: boolean("is_new").notNull().default(false),
    /** Null keeps the product off the homepage. */
    homeSection: homeSection("home_section"),
    /** Order within homepage rows and related products, lowest first. */
    sortOrder: integer("sort_order").notNull().default(0),
    /** Main image, used on tiles and first on the product page. */
    photo: jsonb().$type<Photo>().notNull(),
    /** Further images for the product page. */
    views: jsonb().$type<Photo[]>().notNull().default([]),
    features: text().array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("products_category_id_idx").on(table.categoryId),
    check("products_price_cents_check", sql`${table.priceCents} >= 0`),
    check("products_stock_check", sql`${table.stock} >= 0`),
  ],
);
