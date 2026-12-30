import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin-header";
import { SessionRenewal } from "@/components/session-renewal";
import { SkipLink } from "@/components/skip-link";

export const metadata: Metadata = { robots: { index: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <>
      <SkipLink />
      <SessionRenewal />
      {/* Sent before the role is checked, so the fallback names nothing. */}
      <Suspense
        fallback={
          <div aria-hidden="true">
            <div className="min-h-header" />
            <div className="tabs">&nbsp;</div>
          </div>
        }
      >
        <AdminHeader />
      </Suspense>
      {children}
    </>
  );
}
