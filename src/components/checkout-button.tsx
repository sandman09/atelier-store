"use client";

import { useEffect, useState, useTransition } from "react";

/** Runs a checkout action, which redirects or returns an error to show. */
export function CheckoutButton({
  action,
  className,
  children,
}: {
  action: () => Promise<{ error?: string }>;
  className: string;
  children: React.ReactNode;
}) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  // Pages are hidden rather than unmounted on navigation, which runs this
  // cleanup, so an old message is not there on return.
  useEffect(() => () => setError(undefined), []);

  function handleClick() {
    if (pending) return;
    setError(undefined);
    startTransition(async () => {
      let message: string | undefined;
      try {
        message = (await action())?.error;
      } catch {
        message = "Something went wrong. Please try again.";
      }
      startTransition(() => setError(message));
    });
  }

  return (
    <div>
      {/* aria-disabled while pending, because disabled would drop focus. */}
      <button
        type="button"
        onClick={handleClick}
        aria-disabled={pending}
        aria-busy={pending}
        className={className}
      >
        {children}
      </button>
      <p role="status" className="mt-2 text-caption text-danger empty:hidden">
        {error}
      </p>
    </div>
  );
}
