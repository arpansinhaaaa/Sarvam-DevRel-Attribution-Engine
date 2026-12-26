"use client";

import Link from "next/link";
import { useState } from "react";
import { PublicCard } from "@/components/public-shell";
import { Alert, buttonPrimary } from "@/components/ui";
import { authClient } from "@/lib/auth-client";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const { error: resetError } = await authClient.requestPasswordReset({
        email,
        redirectTo: "/reset-password",
      });
      if (resetError) {
        setPending(false);
        setError(resetError.message ?? "Could not send the reset email.");
        return;
      }
      setSent(true);
      setPending(false);
    } catch {
      setPending(false);
      setError("Could not send the reset email. Check your connection and try again.");
    }
  }

  const inputClass =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:bg-(--ds-neutral-bg) disabled:text-ink-muted";

  return (
    <PublicCard>
      <h1 className="[font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
        Forgot your password?
      </h1>
      <p className="mt-1 text-sm text-ink-muted">
        Enter your account email and we will send you a reset link.
      </p>
      {sent ? (
        <div className="mt-6 space-y-4">
          <Alert tone="success">
            If an account exists for that email, a reset link is on its way.
            Check your inbox and spam folder.
          </Alert>
          <Link
            href="/login"
            className="inline-block text-sm font-semibold text-(--accent-1) underline decoration-border underline-offset-2 hover:decoration-brand"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-ink"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </div>
          {error ? <Alert tone="danger">{error}</Alert> : null}
          <button
            type="submit"
            disabled={pending}
            className={`${buttonPrimary} w-full`}
          >
            {pending ? "Sending..." : "Send reset link"}
          </button>
        </form>
      )}
      {!sent ? (
        <p className="mt-5 text-sm text-ink-muted">
          Remembered it?{" "}
          <Link
            href="/login"
            className="font-semibold text-(--accent-1) underline decoration-border underline-offset-2 hover:decoration-brand"
          >
            Sign in
          </Link>
        </p>
      ) : null}
    </PublicCard>
  );
}
