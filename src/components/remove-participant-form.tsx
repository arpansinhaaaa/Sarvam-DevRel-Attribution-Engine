"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, buttonSecondary } from "@/components/ui";

export default function RemoveParticipantForm({
  organisationId,
  participantId,
  canRemove,
}: {
  organisationId: string;
  participantId: string;
  canRemove: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<"delete" | "anonymise" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function remove(mode: "delete" | "anonymise") {
    if (pending || !canRemove) return;
    setPending(mode);
    setError(null);
    try {
      const response = await fetch(`/api/participants/${participantId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, mode }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setPending(null);
        setError(body.error ?? "Could not remove the developer.");
        return;
      }
      if (mode === "delete") {
        router.push("/app/journeys");
        router.refresh();
        return;
      }
      setPending(null);
      setConfirmDelete(false);
      router.refresh();
    } catch {
      setPending(null);
      setError(
        "Could not remove the developer. Check your connection and try again.",
      );
    }
  }

  if (!canRemove) {
    return (
      <p className="text-sm text-ink-muted">
        Only owners and admins can anonymise or delete developers.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-muted">
        Anonymise clears the developer&apos;s name, email and external id and
        unlinks their events, repositories and consents. Delete removes the
        developer and their linked records.
      </p>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => remove("anonymise")}
          disabled={pending !== null}
          className={buttonSecondary}
        >
          {pending === "anonymise" ? "Anonymising..." : "Anonymise developer"}
        </button>
        {confirmDelete ? (
          <button
            type="button"
            onClick={() => remove("delete")}
            disabled={pending !== null}
            className="min-h-11 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {pending === "delete" ? "Deleting..." : "Confirm delete"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            disabled={pending !== null}
            className="min-h-11 rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
          >
            Delete developer
          </button>
        )}
      </div>
    </div>
  );
}
