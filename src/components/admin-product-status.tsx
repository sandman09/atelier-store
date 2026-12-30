"use client";

import { useEffect, useState, useTransition } from "react";
import { archiveProduct, restoreProduct } from "@/lib/admin-product-actions";

export function ProductStatus({
  productId,
  isActive,
}: {
  productId: number;
  isActive: boolean;
}) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  // As in AddToBag: an old message must not be there on return.
  useEffect(() => () => setError(undefined), []);

  function handleClick() {
    if (pending) return;
    setError(undefined);
    startTransition(async () => {
      let message: string | undefined;
      try {
        const action = isActive ? archiveProduct : restoreProduct;
        message = (await action(productId)).error;
      } catch {
        message = "The status couldn’t be changed. Please try again.";
      }
      startTransition(() => setError(message));
    });
  }

  return (
    <div>
      <p role="status">
        {isActive
          ? "Active. Customers can find it in the store."
          : "Archived. It is hidden from the store and can’t be bought."}
      </p>
      <button
        type="button"
        onClick={handleClick}
        aria-disabled={pending}
        className="btn btn-secondary mt-4"
      >
        {isActive ? "Archive" : "Restore"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
