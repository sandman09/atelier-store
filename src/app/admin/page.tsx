import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";

// The title is sent before the role is checked, so it doesn't name the area.
export const metadata: Metadata = { robots: { index: false } };

export default function AdminPage() {
  return (
    <main id="content" className="container-text min-h-svh flex-1 py-section">
      {/* Everything about the area stays inside the check. */}
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading
          </p>
        }
      >
        <AdminHome />
      </Suspense>
    </main>
  );
}

async function AdminHome() {
  const { email } = await requireAdmin("/admin");

  return (
    <>
      <h1 className="text-title">Store administration</h1>
      <p className="mt-2 wrap-anywhere text-muted">Signed in as {email}</p>
    </>
  );
}
