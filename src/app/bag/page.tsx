import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CartLineControls } from "@/components/cart-line-controls";
import { getCart, type CartLine } from "@/lib/cart";
import { formatPrice } from "@/lib/product";

export const metadata: Metadata = {
  title: "Your bag",
  robots: { index: false },
};

const titleId = "bag-title";

export default function BagPage() {
  return (
    <main id="content" className="container-page min-h-svh flex-1 py-section">
      <h1
        id={titleId}
        tabIndex={-1}
        className="mb-stack text-title focus:outline-none"
      >
        Your bag
      </h1>
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading your bag
          </p>
        }
      >
        <Bag />
      </Suspense>
    </main>
  );
}

async function Bag() {
  const { lines, subtotalCents } = await getCart();

  if (lines.length === 0) {
    return (
      <>
        <p className="mb-stack text-muted">Your bag is empty.</p>
        <Link href="/new-arrivals" className="btn btn-primary">
          Shop new arrivals
        </Link>
      </>
    );
  }

  return (
    <div className="grid items-start gap-stack lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <ul className="border-t">
        {lines.map((line) => (
          <li key={line.id} className="border-b py-6">
            <BagLine line={line} />
          </li>
        ))}
      </ul>
      <dl className="flex items-baseline justify-between gap-4 border-y py-4 text-title lg:sticky lg:top-header">
        <dt>Subtotal</dt>
        <dd>{formatPrice(subtotalCents)}</dd>
      </dl>
    </div>
  );
}

function BagLine({ line }: { line: CartLine }) {
  const { id, slug, name, detail, priceCents, stock, photo, quantity } = line;
  const notice = getNotice(line);

  return (
    <article className="flex gap-4">
      <div className="media-frame aspect-product w-24 shrink-0 self-start md:w-32">
        <Image
          src={photo.src}
          alt={photo.alt}
          fill
          sizes="(min-width: 768px) 8rem, 6rem"
          style={{ objectPosition: photo.position }}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex justify-between gap-4">
          <div>
            <h2 className="text-heading">
              <Link href={`/products/${slug}`} className="link-quiet">
                {name}
              </Link>
            </h2>
            <p className="text-muted">{detail}</p>
            {quantity !== 1 && (
              <p className="mt-1 text-caption text-muted">
                {formatPrice(priceCents)} each
              </p>
            )}
          </div>
          {quantity > 0 && (
            <p className="text-heading">{formatPrice(priceCents * quantity)}</p>
          )}
        </div>
        {notice && <p className="text-caption">{notice}</p>}
        <CartLineControls
          productId={id}
          name={name}
          quantity={quantity}
          stock={stock}
          focusAfterRemove={titleId}
        />
      </div>
    </article>
  );
}

function getNotice({ stock, quantity, reduced }: CartLine) {
  if (stock <= 0) return "Sold out. Not included in your subtotal.";
  if (reduced) return `Only ${stock} left, so we’ve reduced your quantity.`;
  if (quantity === stock) return `Only ${stock} left`;
  return null;
}
