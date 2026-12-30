"use client";

import { authClient } from "@/lib/auth-client";

/**
 * Renews the session where the storefront header, whose AccountLink does the
 * same, isn't shown. Server Components can't update the browser's cookie.
 */
export function SessionRenewal() {
  authClient.useSession();
  return null;
}
