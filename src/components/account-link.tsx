"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { authClient } from "@/lib/auth-client";

/**
 * Links to the account or to sign in. Reading the session through the API here
 * is also what renews it, because the API can update the browser's cookie.
 */
export function AccountLink({ children }: { children: ReactNode }) {
  const { data, error, isPending } = authClient.useSession();
  const signedOut = !data && !error && !isPending;

  return (
    <Link
      href={signedOut ? "/sign-in" : "/account"}
      prefetch={false}
      aria-label={signedOut ? "Sign in" : "Account"}
      className="grid size-11 place-items-center"
    >
      {children}
    </Link>
  );
}
