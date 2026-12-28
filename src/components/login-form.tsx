"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import GoogleIcon from "@/components/google-icon";
import { PublicCard } from "@/components/public-shell";
import { Alert, buttonPrimary } from "@/components/ui";
import { authClient } from "@/lib/auth-client";

export default function LoginForm({
  googleEnabled,
  nextPath = null,
}: {
  googleEnabled: boolean;
  nextPath?: string | null;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
      });
      if (signInError) {
        submittingRef.current = false;
        setPending(false);
        setError(
          signInError.message ??
            "Sign-in failed. Check your email and password.",
        );
        return;
      }
      router.push(nextPath ?? "/app");
      router.refresh();
    } catch {
      submittingRef.current = false;
      setPending(false);
      setError("Sign-in failed. Check your connection and try again.");
    }
  }

  async function handleGoogle() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const { error: socialError } = await authClient.signIn.social({
        provider: "google",
        callbackURL: nextPath ?? "/app",
      });
      if (socialError) {
        submittingRef.current = false;
        setPending(false);
        setError(socialError.message ?? "Could not start Google sign-in.");
      }
    } catch {
      submittingRef.current = false;
      setPending(false);
      setError("Could not start Google sign-in. Try again.");
    }
  }

  const inputClass =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:bg-(--ds-neutral-bg) disabled:text-ink-muted";

  return (
    <PublicCard>
      <h1 className="[font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
        Sign in
      </h1>
      <p className="mt-1 text-sm text-ink-muted">
        Open your BuildTrail workspace or ambassador workspace.
      </p>
      {googleEnabled ? (
        <>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={pending}
            className="mt-6 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60"
          >
            <GoogleIcon />
            Continue with Google
          </button>
          <div className="mt-5 flex items-center gap-3 text-xs text-ink-muted">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      ) : null}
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
            aria-describedby={error ? "login-error" : undefined}
            aria-invalid={error ? true : undefined}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="block text-sm font-semibold text-ink"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-(--accent-1) underline decoration-border underline-offset-2 hover:decoration-brand"
            >
              Forgot password?
            </Link>
          </div>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            aria-describedby={error ? "login-error" : undefined}
            aria-invalid={error ? true : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </div>
        {error ? (
          <Alert tone="danger" id="login-error">
            {error}
          </Alert>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className={`${buttonPrimary} w-full`}
        >
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <p className="mt-5 text-sm text-ink-muted">
        New here?{" "}
        <Link
          href={
            nextPath
              ? `/signup?next=${encodeURIComponent(nextPath)}`
              : "/signup"
          }
          className="font-semibold text-(--accent-1) underline decoration-border underline-offset-2 hover:decoration-brand"
        >
          Create a workspace
        </Link>
      </p>
    </PublicCard>
  );
}
