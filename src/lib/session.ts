import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "./auth";
import { withReturnPath } from "./return-path";

/** The current session, or null. Read from the database once per request. */
export const getSession = cache(async () => {
  // Prerendering a session's shell would cut this query off, and Better Auth
  // logs the failure along with the session token.
  await connection();

  return auth.api.getSession({
    headers: await headers(),
    // Server Components can't write cookies, so renewing here would leave the
    // browser's cookie behind. AccountLink renews the session instead.
    query: { disableRefresh: true },
  });
});

/**
 * The signed-in user; everyone else goes to sign in and then to `returnTo`.
 * Call it in every protected page, Server Action and route handler. Layouts
 * don't run again on navigation, so a check there protects nothing.
 */
export async function requireUser(returnTo: string) {
  const session = await getSession();
  if (!session) redirect(withReturnPath("/sign-in", returnTo));
  return session.user;
}

/** Like requireUser, but customers get the not-found page. */
export async function requireAdmin(returnTo: string) {
  const user = await requireUser(returnTo);
  if (user.role !== "admin") notFound();
  return user;
}
