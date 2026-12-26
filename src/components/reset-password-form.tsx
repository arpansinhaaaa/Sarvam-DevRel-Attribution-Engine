"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PublicCard } from "@/components/public-shell";
import { Alert, buttonPrimary } from "@/components/ui";
import { authClient } from "@/lib/auth-client";

export default function ResetPasswordForm({
  token,
  initialError,
}: {
  token: string | null;
  initialError: string | null;
}) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(initialError);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setError("This reset link is invalid or expired. Request a new one.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const { error: resetError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (resetError) {
        setPending(false);
        setError(resetError.message ?? "Could not reset the password.");
        return;
      }
      router.push("/login");
      router.refresh();
    } catch {
      setPending(false);
      setError("Could not reset the password. Check your connection and try again.");
    }
  }

  const inputClass =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:bg-(--ds-neutral-bg) disabled:text-ink-muted";

  return (
    <PublicCard>
      <h1 className="[font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
        Choose a new password
      </h1>
      <p className="mt-1 text-sm text-ink-muted">
        Use at least 8 characters. You will sign in with the new password.
      </p>
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="password"
            className="block text-sm font-semibold text-ink"
          >
            New password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label
            htmlFor="confirm"
            className="block text-sm font-semibold text-ink"
          >
            Confirm new password
          </label>
          <input
            id="confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className={inputClass}
          />
        </div>
        {error ? <Alert tone="danger">{error}</Alert> : null}
        <button
          type="submit"
          disabled={pending || !token}
          className={`${buttonPrimary} w-full`}
        >
          {pending ? "Saving..." : "Reset password"}
        </button>
      </form>
      <p className="mt-5 text-sm text-ink-muted">
        Need a new link?{" "}
        <Link
          href="/forgot-password"
          className="font-semibold text-(--accent-1) underline decoration-border underline-offset-2 hover:decoration-brand"
        >
          Request another
        </Link>
      </p>
    </PublicCard>
  );
}
