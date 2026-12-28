import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { formatPrice } from "@/lib/product";

type ProductTileProps = {
  product: Product;
  /** Rendered width of the tile, passed to next/image. */
  sizes: string;
  loading?: "eager" | "lazy";
};

export function ProductTile({ product, sizes, loading }: ProductTileProps) {
  const { slug, name, detail, priceCents, stock, isNew, photo } = product;

  const badge = stock <= 0 ? "Sold out" : isNew ? "New" : null;

  return (
    <Link
      href={`/products/${slug}`}
      // Inset the focus ring: rails clip anything drawn outside the tile.
      className="group block h-full focus-visible:-outline-offset-2"
    >
      <div className="media-frame aspect-product">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes={sizes}
          loading={loading}
          style={{ objectPosition: photo.position }}
          className="transition-transform duration-700 ease-standard group-hover:scale-[1.03]"
        />
        {badge && (
          <span className="absolute top-inset left-inset bg-canvas px-1.5 py-0.5 text-micro">
            {badge}
          </span>
        )}
      </div>
      <div className="px-inset pt-3">
        <h3 className="text-caption group-hover:underline group-hover:underline-offset-4">
          {name}
        </h3>
        <p className="text-caption font-normal text-muted">{detail}</p>
        <p className="mt-1 text-caption">{formatPrice(priceCents)}</p>
      </div>
    </Link>
  );
}
