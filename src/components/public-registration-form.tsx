"use client";

import { useRef, useState } from "react";
import { Alert } from "@/components/ui";

export default function PublicRegistrationForm({
  campaignId,
  sourceSlug,
  privacyNotice,
}: {
  campaignId: string;
  sourceSlug: string;
  privacyNotice: string;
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
      <div className="rounded-xl border border-green-200 bg-green-50 p-4">
        <p className="text-sm font-semibold text-green-900">
          You are registered.
        </p>
        <p className="mt-1 text-sm text-green-800">
          Your registration is recorded against this campaign. The programme
          team can now connect your later developer activity to this source.
        </p>
      </div>
    );
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 outline-none transition-colors placeholder:text-neutral-400 focus:border-neutral-900";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="register-name"
          className="block text-sm font-medium text-neutral-700"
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
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label
          htmlFor="register-email"
          className="block text-sm font-medium text-neutral-700"
        >
          Email
        </label>
        <input
          id="register-email"
          type="email"
          required
          maxLength={200}
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
        />
      </div>
      <div className="space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
          Privacy notice
        </p>
        <p className="text-sm text-neutral-700">{privacyNotice}</p>
        <label className="flex items-start gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(event) => setConsentAccepted(event.target.checked)}
            className="mt-0.5"
          />
          <span>
            I have read the privacy notice and agree to my details being used
            to register me for this programme.
          </span>
        </label>
      </div>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <button
        type="submit"
        disabled={pending || !consentAccepted}
        className="w-full rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-60"
      >
        {pending ? "Registering..." : "Register"}
      </button>
    </form>
  );
}
