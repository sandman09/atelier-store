import Link from "next/link";
import { Suspense } from "react";
import { ProductFilter } from "@/components/admin-product-filter";
import { getAdminProducts, productStatuses } from "@/lib/admin-products";
import { formatPrice } from "@/lib/product";
import { requireAdmin } from "@/lib/session";

type ProductsPageProps = PageProps<"/admin/products">;

// No title: it would be sent before the role is checked, and name the area.
export default function AdminProductsPage({ searchParams }: ProductsPageProps) {
  return (
    <main id="content" className="container-page min-h-svh flex-1 py-section">
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading
          </p>
        }
      >
        <Products searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Products({
  searchParams,
}: Pick<ProductsPageProps, "searchParams">) {
  await requireAdmin("/admin/products");

  const params = await searchParams;
  const query = first(params.q).trim().slice(0, 100);
  const status =
    productStatuses.find((value) => value === first(params.status)) ?? "all";
  const products = await getAdminProducts(query, status);
  const count = products.length;

  return (
    <>
      <div className="mb-stack flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title">Products</h1>
        <Link href="/admin/products/new" className="btn btn-primary">
          New product
        </Link>
      </div>
      <ProductFilter query={query} status={status} />
      <p role="status" className="mt-6 mb-4 text-caption text-muted">
        {count === 0
          ? query || status !== "all"
            ? "No products match."
            : "There are no products yet."
          : `${count} ${count === 1 ? "product" : "products"}`}
      </p>
      {count > 0 && (
        <div className="overflow-x-auto border-t">
          <table className="w-full min-w-xl text-left">
            <thead className="text-caption text-muted">
              <tr className="border-b">
                <th scope="col" className="py-3 pr-4">
                  Name
                </th>
                <th scope="col" className="py-3 pr-4">
                  Category
                </th>
                <th scope="col" className="py-3 pr-4 text-right">
                  Price
                </th>
                <th scope="col" className="py-3 pr-4 text-right">
                  Stock
                </th>
                <th scope="col" className="py-3">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b">
                  <th scope="row" className="pr-4 font-medium">
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="link-quiet block py-3 focus-visible:-outline-offset-2"
                    >
                      {product.name}
                    </Link>
                  </th>
                  <td className="py-3 pr-4">{product.category}</td>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    {formatPrice(product.priceCents)}
                  </td>
                  <td className="py-3 pr-4 text-right tabular-nums">
                    {product.stock > 0 ? (
                      product.stock
                    ) : (
                      <span className="font-semibold whitespace-nowrap">
                        0, sold out
                      </span>
                    )}
                  </td>
                  <td
                    className={`py-3 ${product.isActive ? "" : "text-muted"}`}
                  >
                    {product.isActive ? "Active" : "Archived"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}
