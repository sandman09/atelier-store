import Link from "next/link";
import { connection } from "next/server";
import { getSession } from "@/lib/session";
import { AdminNav } from "./admin-nav";
import { SignOutButton } from "./sign-out-button";

/**
 * Hidden from everyone but admins. This protects nothing else: layouts don't
 * run again on navigation, so every admin page calls requireAdmin itself.
 */
export async function AdminHeader() {
  // Outside the try: prerendering stops here, which is not a failure.
  await connection();

  let session;
  try {
    session = await getSession();
  } catch (error) {
    // error.tsx can't catch errors from its own layout. The page reports this.
    console.error("Could not read the session for the admin header", error);
  }
  if (session?.user.role !== "admin") return null;

  return (
    <>
      <header className="container-page flex min-h-header flex-wrap items-center justify-between gap-x-6">
        <Link href="/admin" className="text-title">
          Admin
        </Link>
        <div className="flex flex-wrap items-center gap-x-6">
          <Link href="/" className="link-quiet text-caption">
            Back to the store
          </Link>
          <div>
            <SignOutButton className="link-quiet min-h-11 cursor-pointer text-caption" />
          </div>
        </div>
      </header>
      <AdminNav />
    </>
  );
}
