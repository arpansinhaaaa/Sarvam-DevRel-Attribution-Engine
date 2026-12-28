"use client";

import { useRef, useState } from "react";
import { Alert, buttonPrimary } from "@/components/ui";

export default function PublicRegistrationForm({
  campaignId,
  sourceSlug,
  privacyNotice,
  referralCode,
}: {
  campaignId: string;
  sourceSlug: string;
  privacyNotice: string;
  referralCode?: string;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const inFlightRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId,
          sourceSlug,
          name,
          email,
          consentAccepted,
          ...(referralCode ? { referralCode } : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not complete registration.");
        return;
      }
      setDone(true);
    } catch {
      setError(
        "Could not complete registration. Check your connection and try again.",
      );
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-xl border border-border bg-(--ds-success-bg) p-4">
        <p className="text-sm font-semibold text-(--ds-success)">
          You are registered.
        </p>
        <p className="mt-1 text-sm text-(--ds-success)">
          Your registration is recorded against this campaign. The programme
          team can now connect your later developer activity to this source.
        </p>
      </div>
    );
  }

  const inputClass =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:bg-(--ds-neutral-bg) disabled:text-ink-muted";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="register-name"
          className="block text-sm font-semibold text-ink"
        >
          Your name
        </label>
        <input
          id="register-name"
          type="text"
          required
          minLength={2}
          maxLength={100}
          autoComplete="name"
          aria-describedby={error ? "register-error" : undefined}
          aria-invalid={error ? true : undefined}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label
          htmlFor="register-email"
          className="block text-sm font-semibold text-ink"
        >
          Email
        </label>
        <input
          id="register-email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          aria-describedby={error ? "register-error" : undefined}
          aria-invalid={error ? true : undefined}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
        />
      </div>
      <div className="space-y-2 rounded-xl border border-border bg-surface-muted p-3">
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Privacy notice
        </p>
        <p className="text-sm text-ink-muted">{privacyNotice}</p>
        <label className="flex items-start gap-2 text-sm text-ink-muted">
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(event) => setConsentAccepted(event.target.checked)}
            className="mt-0.5 size-4 accent-brand"
          />
          <span>
            I have read the privacy notice and agree to my details being used
            to register me for this programme.
          </span>
        </label>
      </div>
      {error ? (
        <Alert tone="danger" id="register-error">
          {error}
        </Alert>
      ) : null}
      <button
        type="submit"
        disabled={pending || !consentAccepted}
        className={`${buttonPrimary} w-full`}
      >
        {pending ? "Registering..." : "Register"}
      </button>
    </form>
  );
}
