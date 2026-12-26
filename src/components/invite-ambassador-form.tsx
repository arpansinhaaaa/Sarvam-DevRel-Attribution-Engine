"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

/**
 * Invites a new ambassador. The one-time link is displayed exactly once
 * after creation; only its hash is stored, so it can never be shown again.
 */
export default function InviteAmbassadorForm({
  organisationId,
}: {
  organisationId: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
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
      const response = await fetch("/api/ambassadors/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          email,
          ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not create the invitation.");
        return;
      }
      const body = (await response.json()) as { inviteUrl: string };
      setInviteUrl(body.inviteUrl);
      setEmail("");
      setDisplayName("");
      router.refresh();
    } catch {
      setError(
        "Could not create the invitation. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold tracking-tight text-neutral-900">
        Invite an ambassador
      </h2>
      <p className="mt-1 text-sm text-neutral-600">
        Creates a pending ambassador record and a secure link that expires
        after 14 days and works only once.
      </p>
      {inviteUrl ? (
        <div className="mt-4 rounded-md border border-green-200 bg-green-50 p-3">
          <p className="text-sm font-medium text-green-900">
            Invitation created. Copy this one-time link and send it to the
            ambassador now; it cannot be shown again.
          </p>
          <p className="mt-2 break-all rounded bg-white px-2 py-1 font-mono text-xs text-green-900">
            {inviteUrl}
          </p>
        </div>
      ) : null}
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label
            htmlFor="invite-email"
            className="block text-sm font-medium text-neutral-700"
          >
            Ambassador email
          </label>
          <input
            id="invite-email"
            type="email"
            required
            maxLength={200}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900"
          />
        </div>
        <div>
          <label
            htmlFor="invite-name"
            className="block text-sm font-medium text-neutral-700"
          >
            Display name (optional)
          </label>
          <input
            id="invite-name"
            type="text"
            maxLength={100}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none transition-colors focus:border-neutral-900"
          />
        </div>
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {pending ? "Creating invitation..." : "Create invitation"}
        </button>
      </form>
    </section>
  );
}
