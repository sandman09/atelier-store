import Link from "next/link";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

/**
 * Replaces every layout below the root one, admin's included, so it brings
 * the storefront's header and footer itself.
 */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main
        id="content"
        className="container-text flex flex-1 flex-col items-center justify-center py-section text-center"
      >
        <h1 className="text-title">This page isn’t available</h1>
        <p className="mt-2 text-muted">
          It may have moved, or it may not be open yet.
        </p>
        <Link href="/" className="btn btn-primary mt-stack">
          Back to the store
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
