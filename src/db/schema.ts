import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { Photo } from "../lib/product";
import { user } from "./auth-schema";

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
    /** Whether the store sells it. Ordered products can't be deleted. */
    isActive: boolean("is_active").notNull().default(true),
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

/** Where an order's payment stands. Only src/lib/orders.ts changes it. */
export const paymentStatus = pgEnum("payment_status", [
  /** Waiting for the customer to pay. Holds stock. */
  "pending",
  /** Submitted with a method that takes time to confirm. Holds stock. */
  "processing",
  "paid",
  /** A submitted payment did not go through. Stock has been returned. */
  "failed",
  /** Expired or canceled before payment. Stock has been returned. */
  "canceled",
  /** Stripe took a payment that doesn't match the order; a person decides. */
  "review",
]);

/** A delivery address as entered at Stripe. */
export type ShippingAddress = {
  line1: string | null;
  line2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  /** Two-letter country code. */
  country: string | null;
};

/** Created before the customer is sent to Stripe. Amounts are euro cents. */
export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** For people to refer to. Numbers can be skipped. */
    orderNumber: integer("order_number")
      .notNull()
      .generatedAlwaysAsIdentity()
      .unique(),
    /** The signed-in customer. Accounts with orders can't be deleted. */
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    paymentStatus: paymentStatus("payment_status").notNull().default("pending"),
    subtotalCents: integer("subtotal_cents").notNull(),
    shippingCents: integer("shipping_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    /** Null until the Checkout Session has been created. */
    stripeCheckoutSessionId: text("stripe_checkout_session_id").unique(),
    stripePaymentIntentId: text("stripe_payment_intent_id").unique(),
    /** Copied from Stripe once paid. */
    shippingName: text("shipping_name"),
    shippingAddress: jsonb("shipping_address").$type<ShippingAddress>(),
    /** When the customer can no longer pay and held stock is due back. */
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    /**
     * Set in the same statement that gives the order's stock back, so it is
     * returned once. Unknown for orders in review from before this column.
     */
    stockReturnedAt: timestamp("stock_returned_at", { withTimezone: true }),
    shippedAt: timestamp("shipped_at", { withTimezone: true }),
    carrier: text(),
    trackingNumber: text("tracking_number"),
    /** Never shown to the customer. */
    adminNote: text("admin_note"),
    /** Set once, so revisiting the return page can't empty a newer cart. */
    cartClearedAt: timestamp("cart_cleared_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("orders_user_id_idx").on(table.userId),
    // Read backwards for newest first. `.desc()` would add NULLS LAST, which
    // doesn't match a plain `order by ... desc`.
    index("orders_created_at_idx").on(table.createdAt),
    index("orders_payment_status_created_at_idx").on(
      table.paymentStatus,
      table.createdAt,
    ),
    // One open checkout per customer, so a double click can't hold stock twice.
    uniqueIndex("orders_one_pending_per_user_idx")
      .on(table.userId)
      .where(sql`${table.paymentStatus} = 'pending'`),
    check("orders_subtotal_cents_check", sql`${table.subtotalCents} >= 0`),
    check("orders_shipping_cents_check", sql`${table.shippingCents} >= 0`),
    check(
      "orders_total_cents_check",
      sql`${table.totalCents} = ${table.subtotalCents} + ${table.shippingCents}`,
    ),
    // A paid order can always be traced to its payment at Stripe.
    check(
      "orders_paid_check",
      sql`${table.paymentStatus} <> 'paid' or (${table.paidAt} is not null and ${table.stripeCheckoutSessionId} is not null and ${table.stripePaymentIntentId} is not null)`,
    ),
  ],
);

/** What was ordered, with the name and price it had at the time. */
export const orderItems = pgTable(
  "order_items",
  {
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    productId: integer("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    name: text().notNull(),
    detail: text().notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.orderId, table.productId] }),
    index("order_items_product_id_idx").on(table.productId),
    check(
      "order_items_unit_price_cents_check",
      sql`${table.unitPriceCents} >= 0`,
    ),
    check("order_items_quantity_check", sql`${table.quantity} > 0`),
  ],
);
