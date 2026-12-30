import { and, asc, desc, eq, isNotNull, ne, or, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { categories, products } from "@/db/schema";

const productFields = {
  id: products.id,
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
  categorySlug: categories.slug,
};

/** Archived products are left out here, so no storefront query can show one. */
function selectProducts(condition?: SQL) {
  return db
    .select(productFields)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.isActive, true), condition));
}

export type Product = Awaited<ReturnType<typeof selectProducts>>[number];

/** The homepage's product rows. */
export async function getHomeProducts() {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const rows = await selectProducts(isNotNull(products.homeSection)).orderBy(
    asc(products.sortOrder),
    asc(products.id),
  );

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

  const [product] = await selectProducts(eq(products.slug, slug));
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

  return selectProducts(ne(products.slug, slug))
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

  const rows = await db
    .select({ slug: products.slug })
    .from(products)
    .where(eq(products.isActive, true));
  return rows.map(({ slug }) => slug);
}

/** The most recently added products, newest first. */
export async function getLatestProducts(count: number) {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  // Products inserted together share a timestamp, so break ties by hand order.
  return selectProducts()
    .orderBy(
      desc(products.createdAt),
      asc(products.sortOrder),
      asc(products.id),
    )
    .limit(count);
}

/** A category with its products, or null if there is no such category. */
export async function getCollection(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const [category] = await db
    .select({ id: categories.id, name: categories.name })
    .from(categories)
    .where(eq(categories.slug, slug));
  if (!category) return null;

  return {
    name: category.name,
    products: await selectProducts(
      eq(products.categoryId, category.id),
    ).orderBy(asc(products.sortOrder), asc(products.id)),
  };
}

export async function getCollectionSlugs() {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const rows = await db.select({ slug: categories.slug }).from(categories);
  return rows.map(({ slug }) => slug);
}

/** Products matching every word of a search, those matching by name first. */
export async function searchProducts(query: string) {
  // Reduce the query to plain words, so equivalent searches share a cache
  // entry and nothing in it acts as a pattern.
  const words = query
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    // "loafers" should find "loafer".
    .map((word) =>
      word.length > 3 && /[^s]s$/.test(word) ? word.slice(0, -1) : word,
    );

  return words.length > 0 ? findProducts([...new Set(words)]) : [];
}

async function findProducts(words: string[]) {
  "use cache";
  cacheLife("minutes");
  cacheTag("products");

  const name = searchable(products.name);
  const other = searchable(
    sql`concat_ws(' ', ${products.detail}, ${categories.name}, array_to_string(${products.features}, ' '))`,
  );

  // Names match anywhere, so "shirt" finds "overshirt". The rest matches from
  // the start of a word, so "red" does not find "covered".
  const inName = words.map((word) => sql`strpos(${name}, ${word}) > 0`);
  const matches = words.map((word, i) =>
    or(inName[i], sql`${other} ~ ${"\\m" + word}`),
  );

  return selectProducts(and(...matches))
    .orderBy(
      desc(sql`(${and(...inName)})`),
      asc(products.sortOrder),
      asc(products.id),
    );
}

/** Lowercase text without accents, to compare with the words of a search. */
function searchable(text: SQL | typeof products.name) {
  return sql`regexp_replace(normalize(lower(${text}), NFD), '[\\u0300-\\u036f]', '', 'g')`;
}
