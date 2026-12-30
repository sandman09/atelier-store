"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { adjustStock } from "@/lib/admin-product-actions";
import { MAX_STOCK_CHANGE } from "@/lib/product-input";
import { fieldClass } from "./field-class";

type Result = Awaited<ReturnType<typeof adjustStock>> & { success?: string };

type StockFormProps = {
  productId: number;
  available: number;
  held: number;
  unshipped: number;
  inReview: number;
};

/** Changes stock by an amount, never to one: sales continue meanwhile. */
export function StockForm({
  productId,
  available,
  held,
  unshipped,
  inReview,
}: StockFormProps) {
  const router = useRouter();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [removing, setRemoving] = useState(false);
  const [amount, setAmount] = useState("");
  const [result, setResult] = useState<Result>();
  const [pending, startTransition] = useTransition();
  const [checking, startChecking] = useTransition();
  const visible = useRef(false);
  // Set at once, unlike `pending`: a second submit would apply twice.
  const sending = useRef(false);

  // Pages are hidden rather than unmounted on navigation, which runs this
  // cleanup, so an old message is not there on return.
  useEffect(() => {
    visible.current = true;
    return () => {
      visible.current = false;
      setResult(undefined);
    };
  }, []);

  useEffect(() => {
    if (result?.amountError) input.current?.focus();
  }, [result]);

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || pending) return;

    const typed = amount.trim();
    const units = /^\d+$/.test(typed) ? Number(typed) : 0;
    if (units < 1 || units > MAX_STOCK_CHANGE) {
      setResult({
        amountError: `Enter a whole number from 1 to ${MAX_STOCK_CHANGE}.`,
      });
      return;
    }

    sending.current = true;
    setResult(undefined);
    startTransition(async () => {
      let next: Result;
      try {
        next = await adjustStock(productId, removing ? -units : units);
      } catch {
        next = { unknown: true };
      }
      sending.current = false;
      startTransition(() => {
        if (!next.amountError && !next.error) {
          // Also when the outcome is unknown, so repeating it takes intent.
          setAmount("");
          setRemoving(false);
        }
        if (!visible.current) return;
        setResult(
          next.amountError || next.error || next.unknown
            ? next
            : {
                success: `${units} ${units === 1 ? "unit" : "units"} ${removing ? "removed" : "added"}.`,
              },
        );
      });
    });
  }

  function handleCheck() {
    if (checking) return;
    // Not a page reload, which would lose what is typed in the product form.
    startChecking(() => router.refresh());
  }

  const describedBy = result?.amountError
    ? `${id}-error ${id}-hint`
    : `${id}-hint`;

  return (
    <div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
        {/* Announced when it changes, after saving or checking. */}
        <div
          aria-live="polite"
          aria-atomic="true"
          className="col-span-2 sm:col-span-1"
        >
          <dt className="text-caption">Available to sell</dt>
          <dd className="text-title tabular-nums">{available}</dd>
        </div>
        <div>
          <dt className="text-caption text-muted">In unfinished checkouts</dt>
          <dd className="tabular-nums">{held}</dd>
        </div>
        <div>
          <dt className="text-caption text-muted">Paid, not yet shipped</dt>
          <dd className="tabular-nums">{unshipped}</dd>
        </div>
      </dl>
      {available === 0 && (
        <p className="mt-4 font-medium">
          Nothing to sell, so customers can’t buy it. New products start at 0
          until you add units.
        </p>
      )}
      <p className="mt-4 text-caption text-muted">
        Units in checkouts and paid orders are already taken off the number
        available. Those in checkouts come back if the customer doesn’t pay.
      </p>
      {inReview > 0 && (
        <p className="mt-2 text-caption text-muted">
          {inReview === 1 ? "1 more unit is" : `${inReview} more units are`} in
          orders that need review, and not counted here.
        </p>
      )}

      {/* POST keeps the values out of the URL if this submits before hydration. */}
      <form
        method="post"
        noValidate
        onSubmit={handleSubmit}
        aria-busy={pending}
        className="mt-6 grid gap-4"
      >
        {/* A choice, because many phone number pads have no minus sign. */}
        <fieldset>
          <legend className="text-caption">Change</legend>
          <div className="flex gap-6">
            {[false, true].map((value) => (
              <label
                key={String(value)}
                className="flex min-h-11 cursor-pointer items-center gap-3"
              >
                <input
                  type="radio"
                  name={`${id}-change`}
                  checked={removing === value}
                  onChange={() => {
                    if (!pending) setRemoving(value);
                  }}
                  className="size-5 accent-ink"
                />
                {value ? "Remove" : "Add"}
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor={`${id}-amount`} className="text-caption">
            Units
          </label>
          <input
            ref={input}
            id={`${id}-amount`}
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              // They no longer match what is in the field.
              if (result?.success || result?.amountError) setResult(undefined);
            }}
            readOnly={pending}
            required
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={result?.amountError ? true : undefined}
            aria-describedby={describedBy}
            className={fieldClass}
          />
          {result?.amountError && (
            <p id={`${id}-error`} className="mt-2 text-caption text-danger">
              {result.amountError}
            </p>
          )}
          <p id={`${id}-hint`} className="mt-2 text-caption text-muted">
            How many to add or remove, not the new total.
          </p>
        </div>
        <div>
          {/* aria-disabled while pending, because disabled would drop focus. */}
          <button
            type="submit"
            aria-disabled={pending}
            className="btn btn-secondary"
          >
            {removing ? "Remove units" : "Add units"}
          </button>
          <p role="status" className="mt-3">
            {result?.success}
          </p>
          {result?.error && (
            <p role="alert" className="text-danger">
              {result.error}
            </p>
          )}
          {result?.unknown && (
            <>
              <p role="alert" className="text-danger">
                We couldn’t confirm this change, and it may have been saved.
                Check the number available before trying again.
              </p>
              <button
                type="button"
                onClick={handleCheck}
                aria-disabled={checking}
                className="link min-h-11 cursor-pointer text-caption"
              >
                Update the number
              </button>
            </>
          )}
        </div>
      </form>
    </div>
  );
}
