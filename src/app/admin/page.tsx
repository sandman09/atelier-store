import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";

// No title: it would be sent before the role is checked, and name the area.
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
      <ul className="mt-stack border-t">
        <li className="border-b py-3">
          <Link href="/admin/products" className="link">
            Products
          </Link>
        </li>
        <li className="border-b py-3">
          <Link href="/admin/orders" className="link">
            Orders
          </Link>
        </li>
      </ul>
    </>
  );
}
