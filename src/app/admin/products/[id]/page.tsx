import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductForm } from "@/components/admin-product-form";
import { ProductStatus } from "@/components/admin-product-status";
import { StockForm } from "@/components/admin-stock-form";
import {
  getAdminProduct,
  getCategories,
  getProductStock,
} from "@/lib/admin-products";
import { isProductId } from "@/lib/cart";
import { requireAdmin } from "@/lib/session";

type ProductPageProps = PageProps<"/admin/products/[id]">;

// No title: it would be sent before the role is checked, and name the area.
export default function EditProductPage({ params }: ProductPageProps) {
  return (
    <main id="content" className="container-text min-h-svh flex-1 py-section">
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading
          </p>
        }
      >
        <EditProduct params={params} />
      </Suspense>
    </main>
  );
}

async function EditProduct({ params }: Pick<ProductPageProps, "params">) {
  const { id: param } = await params;
  const id = /^\d{1,10}$/.test(param) ? Number(param) : 0;
  await requireAdmin(
    isProductId(id) ? `/admin/products/${id}` : "/admin/products",
  );
  if (!isProductId(id)) notFound();

  const [product, stock, categories] = await Promise.all([
    getAdminProduct(id),
    getProductStock(id),
    getCategories(),
  ]);
  if (!product || !stock) notFound();
  const { isActive, ...fields } = product;

  return (
    <>
      <Link href="/admin/products" className="link text-caption">
        All products
      </Link>
      <h1 className="mt-4 text-title wrap-anywhere">{product.name}</h1>
      <p className="mt-1 wrap-anywhere text-muted">
        {isActive ? (
          <Link href={`/products/${product.slug}`} className="link-quiet">
            /products/{product.slug}
          </Link>
        ) : (
          `/products/${product.slug}`
        )}
      </p>

      <section
        aria-labelledby="status-title"
        className="mt-stack border-t py-6"
      >
        <h2 id="status-title" className="mb-2 text-heading">
          Status
        </h2>
        <ProductStatus productId={id} isActive={isActive} />
      </section>

      <section aria-labelledby="stock-title" className="border-t py-6">
        <h2 id="stock-title" className="mb-4 text-heading">
          Stock
        </h2>
        <StockForm productId={id} {...stock} />
      </section>

      <section aria-labelledby="details-title" className="border-t py-6">
        <h2 id="details-title" className="mb-4 text-heading">
          Details
        </h2>
        <ProductForm product={fields} categories={categories} />
      </section>
    </>
  );
}
