import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AddToBag } from "@/components/add-to-bag";
import { ProductTile } from "@/components/product-tile";
import {
  getProduct,
  getProductSlugs,
  getRelatedProducts,
} from "@/lib/catalog";
import { formatPrice, getStockLabel, type Photo } from "@/lib/product";

const layout =
  "grid gap-px md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]";

export async function generateStaticParams() {
  const slugs = await getProductSlugs();
  // An empty list fails the build, so an empty catalogue prerenders one page
  // that is not found.
  if (slugs.length === 0) return [{ slug: "__placeholder__" }];
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/products/[slug]">): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return { title: "Page not available" };

  const { name, description, photo } = product;
  return {
    title: name,
    description,
    openGraph: {
      title: name,
      description,
      images: [{ url: photo.src, alt: photo.alt }],
    },
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <main id="content" className="flex-1">
      {/* Reading params inside the boundary lets every product link share one
          prefetched shell. */}
      <Suspense fallback={<ProductFallback />}>
        <ProductDetails params={params} />
      </Suspense>
    </main>
  );
}

async function ProductDetails({
  params,
}: Pick<PageProps<"/products/[slug]">, "params">) {
  const product = await getProduct((await params).slug);
  if (!product) notFound();

  const { slug, name, detail, priceCents, stock, photo, views } = product;
  const relatedProducts = await getRelatedProducts(slug, product.categoryId, 4);

  return (
    <>
      {/* On mobile the information sits between the first image and the rest;
          from md it is a column that stays in view beside them. */}
      <article className={layout}>
        <ProductImage photo={photo} main />

        <div className="md:col-start-2 md:row-span-2 md:row-start-1">
          <div className="px-gutter py-stack md:sticky md:top-header">
            <nav aria-label="Breadcrumb">
              <ol className="flex gap-2 text-caption text-muted">
                <li>
                  <Link href="/" className="link-quiet">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <Link
                    href={`/collections/${product.categorySlug}`}
                    className="link-quiet"
                  >
                    {product.category}
                  </Link>
                </li>
              </ol>
            </nav>

            <h1 className="mt-stack text-display">{name}</h1>
            <p className="mt-1 text-muted">{detail}</p>

            <div className="mt-6 flex items-baseline justify-between gap-4 border-y py-4">
              <p className="text-title">{formatPrice(priceCents)}</p>
              <p
                className={`text-caption ${stock > 0 ? "text-ink" : "text-muted"}`}
              >
                {getStockLabel(stock)}
              </p>
            </div>

            <AddToBag
              key={product.id}
              productId={product.id}
              soldOut={stock <= 0}
            />

            <p className="mt-6 max-w-text">{product.description}</p>

            {product.features.length > 0 && (
              <>
                <h2 className="mt-stack text-heading">Details</h2>
                <ul className="mt-2 border-t">
                  {product.features.map((feature) => (
                    <li key={feature} className="border-b py-3">
                      {feature}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>

        <div className="grid content-start gap-px md:col-start-1">
          {views.map((view) => (
            <ProductImage key={view.alt} photo={view} />
          ))}
        </div>
      </article>

      <section aria-labelledby="related-title" className="pt-section">
        <h2 id="related-title" className="container-page mb-stack text-title">
          You may also like
        </h2>
        <ul className="grid-products md:grid-cols-4">
          {relatedProducts.map((related) => (
            <li key={related.slug}>
              <ProductTile
                product={related}
                sizes="(min-width: 768px) 25vw, 50vw"
              />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

/** Holds the page layout while a product loads, so nothing shifts. */
function ProductFallback() {
  return (
    <div className={`${layout} min-h-svh content-start`}>
      <div className="media-frame aspect-product" />
      <p role="status" className="px-gutter py-stack text-muted">
        Loading product
      </p>
    </div>
  );
}

function ProductImage({ photo, main }: { photo: Photo; main?: boolean }) {
  const { src, alt, position, closeUp } = photo;

  return (
    <div className="media-frame aspect-product">
      <Image
        src={src}
        alt={alt}
        fill
        // Close-ups are scaled up, so they need a larger file than their box.
        sizes={
          closeUp
            ? "(min-width: 768px) 120vw, 200vw"
            : "(min-width: 768px) 60vw, 100vw"
        }
        loading={main ? "eager" : "lazy"}
        fetchPriority={main ? "high" : "auto"}
        style={{
          objectPosition: position,
          transform: closeUp && `scale(${closeUp.scale})`,
          transformOrigin: closeUp?.origin,
        }}
      />
    </div>
  );
}
