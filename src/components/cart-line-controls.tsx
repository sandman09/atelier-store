"use client";

import { useState, useTransition } from "react";
import { removeFromCart, setCartQuantity } from "@/lib/cart-actions";

type CartLineControlsProps = {
  productId: number;
  name: string;
  /** 0 when the product has sold out. */
  quantity: number;
  stock: number;
  /** Id of the element that takes focus once the line is gone. */
  focusAfterRemove: string;
};

const stepClass =
  "size-11 cursor-pointer aria-disabled:cursor-not-allowed aria-disabled:opacity-40";

export function CartLineControls({
  productId,
  name,
  quantity,
  stock,
  focusAfterRemove,
}: CartLineControlsProps) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<{ error?: string }>, after?: () => void) {
    if (pending) return;
    setError(undefined);
    startTransition(async () => {
      let message: string | undefined;
      try {
        message = (await action()).error;
        after?.();
      } catch {
        message = "We couldn’t update your bag. Please try again.";
      }
      startTransition(() => setError(message));
    });
  }

  function step(change: 1 | -1) {
    const next = quantity + change;
    if (next < 1 || next > stock) return;
    run(() => setCartQuantity(productId, next));
  }

  return (
    <div>
      <div aria-busy={pending} className="flex items-center gap-6">
        {quantity > 0 && (
          <div
            role="group"
            aria-label={`Quantity of ${name}`}
            className="flex items-center rounded-control border border-line-strong"
          >
            {/* aria-disabled, because disabled would drop keyboard focus. */}
            <button
              type="button"
              onClick={() => step(-1)}
              aria-disabled={pending || quantity <= 1}
              aria-label={`Decrease quantity of ${name}`}
              className={stepClass}
            >
              −
            </button>
            <span aria-live="polite" className="min-w-6 text-center">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => step(1)}
              aria-disabled={pending || quantity >= stock}
              aria-label={`Increase quantity of ${name}`}
              className={stepClass}
            >
              +
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() =>
            run(
              () => removeFromCart(productId),
              () => document.getElementById(focusAfterRemove)?.focus(),
            )
          }
          aria-disabled={pending}
          aria-label={`Remove ${name}`}
          className="link min-h-11 cursor-pointer text-caption"
        >
          Remove
        </button>
      </div>
      <p role="status" className="text-caption text-danger">
        {error}
      </p>
    </div>
  );
}
