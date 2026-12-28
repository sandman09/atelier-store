import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductGrid } from "@/components/product-grid";
import { getCollection, getCollectionSlugs } from "@/lib/catalog";

export async function generateStaticParams() {
  const slugs = await getCollectionSlugs();
  // An empty list fails the build, so an empty catalogue prerenders one page
  // that is not found.
  if (slugs.length === 0) return [{ slug: "__placeholder__" }];
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return { title: "Page not available" };

  return {
    title: collection.name,
    description: `Shop ${collection.name.toLowerCase()} at Atelier Store.`,
  };
}

export default function CollectionPage({
  params,
}: PageProps<"/collections/[slug]">) {
  return (
    <main id="content" className="flex-1">
      {/* Reading params inside the boundary lets every collection link share
          one prefetched shell. */}
      <Suspense fallback={<CollectionFallback />}>
        <Collection params={params} />
      </Suspense>
    </main>
  );
}

async function Collection({
  params,
}: Pick<PageProps<"/collections/[slug]">, "params">) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();

  const { name, products } = collection;

  return (
    <>
      <h1 className="container-page py-stack text-title">{name}</h1>
      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <p className="container-page text-muted">
          Nothing here just yet. Please check back soon.
        </p>
      )}
    </>
  );
}

/** Holds the page height while a collection loads, so the footer stays put. */
function CollectionFallback() {
  return (
    <p
      role="status"
      className="container-page min-h-svh py-stack text-title text-muted"
    >
      Loading collection
    </p>
  );
}
