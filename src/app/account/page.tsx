import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { getOrders, paymentLabels } from "@/lib/orders";
import { formatPrice } from "@/lib/product";
import { requireUser } from "@/lib/session";

const dateFormat = new Intl.DateTimeFormat("en-IE", {
  dateStyle: "long",
  timeZone: "Europe/Lisbon",
});

export const metadata: Metadata = {
  title: "Account",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <main id="content" className="container-text min-h-svh flex-1 py-section">
      <h1 className="mb-stack text-title">Account</h1>
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading your account
          </p>
        }
      >
        <AccountDetails />
      </Suspense>
    </main>
  );
}

async function AccountDetails() {
  const { id, name, email } = await requireUser("/account");
  const orders = await getOrders(id);

  return (
    <>
      <dl className="mb-stack border-t wrap-anywhere">
        <div className="border-b py-3">
          <dt className="text-caption text-muted">Name</dt>
          <dd>{name}</dd>
        </div>
        <div className="border-b py-3">
          <dt className="text-caption text-muted">Email</dt>
          <dd>{email}</dd>
        </div>
      </dl>
      <h2 className="mb-4 text-heading">Orders</h2>
      {orders.length === 0 ? (
        <p className="mb-stack text-muted">You have no orders yet.</p>
      ) : (
        <ul className="mb-stack border-t">
          {orders.map((order) => (
            <li
              key={order.id}
              className="flex justify-between gap-4 border-b py-3"
            >
              <div>
                {/* An unpaid order is finished or canceled from the bag. */}
                <Link
                  href={
                    order.paymentStatus === "pending"
                      ? "/bag"
                      : `/account/orders/${order.id}`
                  }
                  className="link"
                >
                  {dateFormat.format(order.createdAt)}
                </Link>
                <p className="mt-1 text-caption text-muted">
                  {paymentLabels[order.paymentStatus]}
                </p>
              </div>
              <p>{formatPrice(order.totalCents)}</p>
            </li>
          ))}
        </ul>
      )}
      <SignOutButton />
    </>
  );
}
