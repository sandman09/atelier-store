import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductGrid } from "@/components/product-grid";
import { SearchForm } from "@/components/search-form";
import { getLatestProducts, searchProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Search",
  description: "Search the Atelier Store collection.",
  robots: { index: false },
};

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <main id="content" className="min-h-svh flex-1">
      <h1 className="container-page pt-stack text-title">Search</h1>
      {/* Reading searchParams inside the boundary keeps the page shell static. */}
      <Suspense>
        <Search searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Search({
  searchParams,
}: Pick<PageProps<"/search">, "searchParams">) {
  const { q } = await searchParams;
  const query = ((Array.isArray(q) ? q[0] : q) ?? "").trim().slice(0, 100);

  return (
    <>
      <div className="container-page pt-4 pb-stack">
        <SearchForm query={query} />
      </div>
      {query ? (
        // The key shows the fallback again for each new search.
        <Suspense
          key={query}
          fallback={
            <p role="status" className="container-page text-muted">
              Searching
            </p>
          }
        >
          <Results query={query} />
        </Suspense>
      ) : (
        <Suggestions />
      )}
    </>
  );
}

async function Results({ query }: { query: string }) {
  const products = await searchProducts(query);
  const count = products.length;

  return (
    <>
      <p
        role="status"
        className="container-page mb-stack wrap-anywhere text-muted"
      >
        {count === 0
          ? `Nothing matches “${query}”. Check the spelling or try a broader word.`
          : `${count} ${count === 1 ? "result" : "results"} for “${query}”`}
      </p>
      {count > 0 ? <ProductGrid products={products} /> : <Suggestions />}
    </>
  );
}

async function Suggestions() {
  const products = await getLatestProducts(4);
  if (products.length === 0) return null;

  return (
    <section aria-labelledby="suggestions-title">
      <h2 id="suggestions-title" className="container-page mb-4 text-heading">
        New arrivals
      </h2>
      <ProductGrid products={products} />
    </section>
  );
}
