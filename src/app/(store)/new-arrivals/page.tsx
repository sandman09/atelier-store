import type { Metadata } from "next";
import { ProductGrid } from "@/components/product-grid";
import { getLatestProducts } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "New arrivals",
  description: "The latest pieces to arrive at Atelier Store.",
};

export default async function NewArrivalsPage() {
  const products = await getLatestProducts(24);

  return (
    <main id="content" className="flex-1">
      <div className="container-page py-stack">
        <h1 className="text-title">New arrivals</h1>
        <p className="mt-1 text-muted">The latest pieces, newest first.</p>
      </div>

      {products.length > 0 ? (
        <ProductGrid products={products} />
      ) : (
        <p className="container-page text-muted">
          Nothing new just yet. Please check back soon.
        </p>
      )}
    </main>
  );
}
