import Image from "next/image";
import Link from "next/link";
import { ProductTile } from "@/components/product-tile";
import { campaigns, collections } from "@/lib/campaigns";
import { getHomeProducts } from "@/lib/catalog";

export default async function Home() {
  const { newIn, leather, menswear } = await getHomeProducts();

  return (
    <main id="content" className="flex-1">
      <section aria-labelledby="hero-title" className="stage text-canvas">
        <div className="media-frame media-scrim">
          <Image
            src={campaigns.winter.src}
            alt={campaigns.winter.alt}
            fill
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
            style={{ objectPosition: campaigns.winter.position }}
          />
        </div>
        {/* The stage runs past the fold on desktop; the deep padding keeps the
            button in the first view. */}
        <div className="container-page pb-section">
          <h1 id="hero-title" className="text-display">
            The Winter Collection
          </h1>
          <p className="mt-1">Sharp tailoring, fringe and deep color.</p>
          <Link href="/#new-in" className="btn btn-overlay mt-6">
            Shop new in
          </Link>
        </div>
      </section>

      <section
        id="new-in"
        aria-labelledby="new-in-title"
        className="scroll-mt-header pt-section"
      >
        <h2 id="new-in-title" className="container-page mb-stack text-title">
          New in
        </h2>
        <ul className="rail pb-4">
          {newIn.map((product) => (
            <li key={product.slug}>
              <ProductTile
                product={product}
                sizes="(min-width: 1024px) 23vw, (min-width: 768px) 40vw, 70vw"
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Collections" className="grid-split pt-section">
        {collections.map(({ slug, name, photo }) => (
          <Link
            key={slug}
            id={slug}
            href={`/collections/${slug}`}
            // Collection pages do not exist yet; drop this once they do.
            prefetch={false}
            className="group media-frame media-scrim aspect-product scroll-mt-header text-canvas focus-visible:-outline-offset-4"
          >
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              style={{ objectPosition: photo.position }}
              className="transition-transform duration-700 ease-standard group-hover:scale-[1.03]"
            />
            <div className="absolute inset-x-0 bottom-0 z-1 p-gutter">
              <h2 className="text-display">{name}</h2>
              <span className="link mt-1 inline-block">
                Explore the collection
              </span>
            </div>
          </Link>
        ))}
      </section>

      <section
        id="leather"
        aria-labelledby="leather-title"
        className="scroll-mt-header pt-section"
      >
        <div className="container-page mb-stack">
          <h2 id="leather-title" className="text-title">
            Leather goods
          </h2>
          <p className="mt-1 text-muted">
            Structured totes, soft shapes and a loafer to go with them.
          </p>
        </div>
        <div className="grid-split gap-y-10">
          <div className="media-frame aspect-product md:aspect-auto">
            <Image
              src={campaigns.leather.src}
              alt={campaigns.leather.alt}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
            />
          </div>
          <ul className="grid grid-cols-2 gap-x-px gap-y-10">
            {leather.map((product) => (
              <li key={product.slug}>
                <ProductTile
                  product={product}
                  sizes="(min-width: 768px) 25vw, 50vw"
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section
        id="evening"
        aria-labelledby="evening-title"
        className="stage mt-section scroll-mt-header text-canvas"
      >
        <div className="media-frame media-scrim">
          <Image
            src={campaigns.evening.src}
            alt={campaigns.evening.alt}
            fill
            sizes="100vw"
            style={{ objectPosition: campaigns.evening.position }}
          />
        </div>
        <div className="container-page pb-section text-center">
          <h2 id="evening-title" className="text-display">
            After Dark
          </h2>
          <p className="mt-1">Satin, sheer layers and black for the evening.</p>
          <Link
            href="/collections/evening"
            prefetch={false}
            className="btn btn-overlay mt-6"
          >
            Explore evening
          </Link>
        </div>
      </section>

      <section
        id="menswear"
        aria-labelledby="menswear-title"
        className="scroll-mt-header pt-section"
      >
        <h2 id="menswear-title" className="container-page mb-stack text-title">
          Menswear
        </h2>
        {/* Four across from md, so four products never leave one on its own row. */}
        <ul className="grid-products md:grid-cols-4">
          {menswear.map((product) => (
            <li key={product.slug}>
              <ProductTile
                product={product}
                sizes="(min-width: 768px) 25vw, 50vw"
              />
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
