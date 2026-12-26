"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AcceptTeamInviteButton({ token }: { token: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function accept() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/team/invites/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not accept the invitation.");
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setError(
        "Could not accept the invitation. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p
          role="alert"
          className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
      <button
        type="button"
        onClick={() => void accept()}
        disabled={pending}
        className="min-h-11 w-full rounded-xl bg-brand px-4 text-sm font-semibold text-on-brand disabled:opacity-60"
      >
        {pending ? "Joining..." : "Accept invitation"}
      </button>
    </div>
  );
}
