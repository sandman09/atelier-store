import type { Product } from "@/lib/catalog";
import { ProductTile } from "./product-tile";

/** Full-bleed product listing. Use it outside a container. */
export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <ul className="grid-products">
      {products.map((product, index) => (
        <li key={product.slug}>
          <ProductTile
            product={product}
            sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
            // The first row is in view on load.
            loading={index < 4 ? "eager" : "lazy"}
          />
        </li>
      ))}
    </ul>
  );
}
