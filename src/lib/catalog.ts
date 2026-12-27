import { asc, desc, eq, isNotNull, ne } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { categories, products } from "@/db/schema";

const productFields = {
  slug: products.slug,
  name: products.name,
  detail: products.detail,
  description: products.description,
  priceCents: products.priceCents,
  stock: products.stock,
  isNew: products.isNew,
  homeSection: products.homeSection,
  photo: products.photo,
  views: products.views,
  features: products.features,
  categoryId: products.categoryId,
  category: categories.name,
};

function selectProducts() {
  return db
    .select(productFields)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id));
}

export type Product = Awaited<ReturnType<typeof selectProducts>>[number];

/** The homepage's product rows. */
export async function getHomeProducts() {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const rows = await selectProducts()
    .where(isNotNull(products.homeSection))
    .orderBy(asc(products.sortOrder), asc(products.id));

  return {
    newIn: rows.filter((product) => product.homeSection === "new_in"),
    leather: rows.filter((product) => product.homeSection === "leather"),
    menswear: rows.filter((product) => product.homeSection === "menswear"),
  };
}

export async function getProduct(slug: string): Promise<Product | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const [product] = await selectProducts().where(eq(products.slug, slug));
  return product ?? null;
}

/** Other products, those in the same category first. */
export async function getRelatedProducts(
  slug: string,
  categoryId: number,
  count: number,
) {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  return selectProducts()
    .where(ne(products.slug, slug))
    .orderBy(
      desc(eq(products.categoryId, categoryId)),
      asc(products.sortOrder),
      asc(products.id),
    )
    .limit(count);
}

export async function getProductSlugs() {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const rows = await db.select({ slug: products.slug }).from(products);
  return rows.map(({ slug }) => slug);
}
