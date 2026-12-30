"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton({
  className = "btn btn-secondary",
}: {
  className?: string;
}) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    setPending(true);
    setFailed(false);
    try {
      const { error } = await authClient.signOut();
      if (!error) {
        // A full load drops private pages kept in memory.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/");
        return;
      }
    } catch {
      // Reported below, like an error response.
    }
    setFailed(true);
    setPending(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className={className}
      >
        Sign out
      </button>
      {failed && (
        <p role="alert" className="mt-4 text-danger">
          You’re still signed in. Please try again.
        </p>
      )}
    </>
  );
}
