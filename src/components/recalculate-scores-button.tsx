"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RecalculateScoresButton({
  organisationId,
  canConfigure,
}: {
  organisationId: string;
  canConfigure: boolean;
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  if (!canConfigure) return null;

  async function handleClick() {
    setPending(true);
    setError(null);
    setMessage(null);
    const response = await fetch("/api/hub/scores/recalculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organisationId }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response
        .json()
        .catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Could not recalculate scores.");
      return;
    }
    const body = (await response.json()) as { stored: number };
    setMessage(`Stored ${body.stored} score snapshot(s).`);
    router.refresh();
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-60"
      >
        {pending ? "Recalculating..." : "Store score snapshots"}
      </button>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
          {message}
        </p>
      ) : null}
    </div>
  );
}
