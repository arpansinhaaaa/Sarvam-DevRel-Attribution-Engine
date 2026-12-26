"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { AMBASSADOR_PRIVACY_NOTICE } from "@/lib/consent";

/** Accepts a single-use ambassador invitation and opens the workspace. */
export default function AcceptInviteForm({ token }: { token: string }) {
  const router = useRouter();
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleAccept() {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/ambassadors/invites/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, consentAccepted }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not accept the invitation.");
        submittingRef.current = false;
        setPending(false);
        return;
      }
      router.push("/ambassador");
      router.refresh();
    } catch {
      setError(
        "Could not accept the invitation. Check your connection and try again.",
      );
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Privacy notice
        </p>
        <p className="mt-1 text-sm text-neutral-700">
          {AMBASSADOR_PRIVACY_NOTICE}
        </p>
      </div>
      <label className="flex items-start gap-2 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={consentAccepted}
          onChange={(event) => setConsentAccepted(event.target.checked)}
          className="mt-0.5"
        />
        <span>
          I have read the privacy notice and agree to my details being used to
          manage the ambassador programme.
        </span>
      </label>
      <button
        type="button"
        onClick={handleAccept}
        disabled={pending || !consentAccepted}
        className="w-full rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Accepting invitation..." : "Accept invitation"}
      </button>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
