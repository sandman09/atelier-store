import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { getReturnPath, withReturnPath } from "@/lib/return-path";
import { getSession } from "@/lib/session";

const copy = {
  "sign-in": {
    title: "Sign in",
    question: "New to Atelier Store?",
    other: "/sign-up",
    link: "Create an account",
  },
  "sign-up": {
    title: "Create an account",
    question: "Already have an account?",
    other: "/sign-in",
    link: "Sign in",
  },
} as const;

type AuthPageProps = {
  mode: keyof typeof copy;
  searchParams: PageProps<"/sign-in">["searchParams"];
};

/** The sign-in and sign-up pages. */
export function AuthPage({ mode, searchParams }: AuthPageProps) {
  return (
    <main id="content" className="min-h-svh flex-1">
      <div className="mx-auto w-full max-w-md px-gutter py-section">
        <h1 className="mb-stack text-title">{copy[mode].title}</h1>
        <Suspense
          fallback={
            <p role="status" className="text-muted">
              Loading
            </p>
          }
        >
          <Content mode={mode} searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function Content({ mode, searchParams }: AuthPageProps) {
  const returnPath = getReturnPath((await searchParams).next);
  if (await getSession()) redirect(returnPath);

  const { question, other, link } = copy[mode];
  return (
    <>
      <AuthForm mode={mode} returnPath={returnPath} />
      <p className="mt-stack text-muted">
        {question}{" "}
        <Link href={withReturnPath(other, returnPath)} className="link text-ink">
          {link}
        </Link>
      </p>
    </>
  );
}
