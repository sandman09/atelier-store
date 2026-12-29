import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { CartLineControls } from "@/components/cart-line-controls";
import { CheckoutButton } from "@/components/checkout-button";
import { OrderItems } from "@/components/order-items";
import { getCart, type CartLine } from "@/lib/cart";
import {
  cancelCheckout,
  continueCheckout,
  startCheckout,
} from "@/lib/checkout-actions";
import { getOrderItems, getPendingOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/product";
import { getSession } from "@/lib/session";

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
  const session = await getSession();
  const pending = session && (await getPendingOrder(session.user.id));
  // The order has already taken its stock, so the cart would look sold out.
  if (pending) return <OpenCheckout order={pending} />;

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
      <div className="lg:sticky lg:top-header">
        <dl className="flex items-baseline justify-between gap-4 border-y py-4 text-title">
          <dt>Subtotal</dt>
          <dd>{formatPrice(subtotalCents)}</dd>
        </dl>
        <p className="my-4 text-caption text-muted">
          VAT included. Free delivery, within Portugal only.
        </p>
        {subtotalCents > 0 && (
          <CheckoutButton
            action={startCheckout.bind(null, subtotalCents)}
            className="btn btn-primary w-full"
          >
            Checkout
          </CheckoutButton>
        )}
      </div>
    </div>
  );
}

async function OpenCheckout({
  order,
}: {
  order: { id: string; totalCents: number };
}) {
  const items = await getOrderItems(order.id);

  return (
    <div className="max-w-2xl">
      <p className="mb-stack text-muted">
        We’re holding these items for a short time while you pay. To change
        them, cancel the checkout first.
      </p>
      <OrderItems items={items} totalCents={order.totalCents} />
      <div className="flex flex-wrap gap-4">
        <CheckoutButton action={continueCheckout} className="btn btn-primary">
          Continue to payment
        </CheckoutButton>
        <CheckoutButton action={cancelCheckout} className="btn btn-secondary">
          Cancel checkout
        </CheckoutButton>
      </div>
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
