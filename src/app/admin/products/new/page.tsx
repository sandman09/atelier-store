import Link from "next/link";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin-product-form";
import { getCategories, getNextSortOrder } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/session";

// No title: it would be sent before the role is checked, and name the area.
export default function NewProductPage() {
  return (
    <main id="content" className="container-text min-h-svh flex-1 py-section">
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading
          </p>
        }
      >
        <NewProduct />
      </Suspense>
    </main>
  );
}

async function NewProduct() {
  await requireAdmin("/admin/products/new");

  const [categories, nextSortOrder] = await Promise.all([
    getCategories(),
    getNextSortOrder(),
  ]);

  return (
    <>
      <Link href="/admin/products" className="link text-caption">
        All products
      </Link>
      <h1 className="mt-4 mb-stack text-title">New product</h1>
      <ProductForm categories={categories} nextSortOrder={nextSortOrder} />
    </>
  );
}
