import type { Metadata } from "next";
import { Suspense } from "react";
import { SignOutButton } from "@/components/sign-out-button";
import { requireUser } from "@/lib/session";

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
  const { name, email } = await requireUser("/account");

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
      <SignOutButton />
    </>
  );
}
