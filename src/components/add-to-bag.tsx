"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { addToCart } from "@/lib/cart-actions";

export function AddToBag({
  productId,
  soldOut,
}: {
  productId: number;
  soldOut: boolean;
}) {
  const [result, setResult] = useState<{ error?: string }>();
  const [pending, startTransition] = useTransition();

  // Pages are hidden rather than unmounted on navigation, which runs this
  // cleanup, so an old message is not there on return.
  useEffect(() => () => setResult(undefined), []);

  function handleClick() {
    if (pending) return;
    setResult(undefined);
    startTransition(async () => {
      let next: { error?: string };
      try {
        next = await addToCart(productId);
      } catch {
        next = { error: "We couldn’t update your bag. Please try again." };
      }
      startTransition(() => setResult(next));
    });
  }

  return (
    <div className="mt-6">
      {/* aria-disabled while pending, because disabled would drop focus. */}
      <button
        type="button"
        onClick={handleClick}
        disabled={soldOut}
        aria-disabled={pending}
        className="btn btn-primary w-full"
      >
        {soldOut ? "Sold out" : "Add to bag"}
      </button>
      <div role="status">
        {result && (
          <p className="mt-3 flex justify-between gap-4">
            <span className={result.error && "text-danger"}>
              {result.error ?? "Added to your bag."}
            </span>
            <Link href="/bag" className="link shrink-0">
              View bag
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
