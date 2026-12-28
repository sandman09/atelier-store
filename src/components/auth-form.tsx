"use client";

import { useState, type SubmitEvent } from "react";
import { authClient } from "@/lib/auth-client";

const fieldClass =
  // iOS zooms in on fields with text under 16px.
  "mt-2 h-control w-full rounded-control border border-line-strong px-4 text-base md:text-body";

export function AuthForm({
  mode,
  returnPath,
}: {
  mode: "sign-in" | "sign-up";
  returnPath: string;
}) {
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const signUp = mode === "sign-up";

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email"));
    const password = String(data.get("password"));
    setError(undefined);
    setPending(true);

    try {
      const result = signUp
        ? await authClient.signUp.email({
            name: String(data.get("name")).trim(),
            email,
            password,
          })
        : await authClient.signIn.email({ email, password });

      if (!result.error) {
        // A full load drops routes kept in memory from before signing in.
        window.location.assign(returnPath);
        return;
      }
      setError(
        result.error.message ?? "Something went wrong. Please try again.",
      );
    } catch {
      setError("We couldn’t reach the store. Please try again.");
    }
    setPending(false);
  }

  return (
    // POST keeps the password out of the URL if this submits before hydration.
    <form method="post" onSubmit={handleSubmit} className="grid gap-6">
      {signUp && (
        <label className="text-caption">
          Name
          <input
            name="name"
            autoComplete="name"
            required
            maxLength={100}
            pattern=".*\S.*"
            title="Enter your name"
            className={fieldClass}
          />
        </label>
      )}
      <label className="text-caption">
        Email
        <input
          type="email"
          name="email"
          autoComplete="email"
          required
          className={fieldClass}
        />
      </label>
      <div>
        <label className="text-caption">
          Password
          <input
            type="password"
            name="password"
            autoComplete={signUp ? "new-password" : "current-password"}
            required
            minLength={signUp ? 8 : undefined}
            maxLength={128}
            aria-describedby={signUp ? "password-hint" : undefined}
            className={fieldClass}
          />
        </label>
        {signUp && (
          <p id="password-hint" className="mt-2 text-caption text-muted">
            At least 8 characters
          </p>
        )}
      </div>
      {error && (
        <p role="alert" className="text-danger">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className="btn btn-primary">
        {signUp ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}
