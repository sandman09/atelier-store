import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { withReturnPath } from "@/lib/return-path";

/**
 * Sends visitors without a session cookie to sign in before anything renders.
 * It doesn't validate the cookie: requireUser and requireAdmin in
 * src/lib/session.ts are what protect a page.
 */
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(
    new URL(withReturnPath("/sign-in", pathname + search), request.url),
  );
}

export const config = { matcher: ["/account/:path*", "/admin/:path*"] };
