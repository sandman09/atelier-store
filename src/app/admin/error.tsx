"use client";

import { useEffect } from "react";

export default function AdminError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Customers can see this too if checking their role fails.
  return (
    <main id="content" className="container-text min-h-svh flex-1 py-section">
      <div role="alert">
        <h1 className="text-title">Something went wrong</h1>
        <p className="mt-2 text-muted">
          This page couldn’t be loaded. Please try again.
        </p>
      </div>
      <button
        type="button"
        onClick={() => retry()}
        className="btn btn-primary mt-stack"
      >
        Try again
      </button>
    </main>
  );
}
