"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { AmbassadorStatus } from "@/lib/rbac";

const STATUS_OPTIONS: AmbassadorStatus[] = [
  "pending",
  "active",
  "inactive",
  "suspended",
  "archived",
];

/**
 * Manual, evidence-based status change. The reason is recorded in the
 * status history; inactivity alone never changes a status automatically.
 */
export default function AmbassadorStatusForm({
  ambassadorId,
  organisationId,
  currentStatus,
}: {
  ambassadorId: string;
  organisationId: string;
  currentStatus: AmbassadorStatus;
}) {
  const router = useRouter();
  const [status, setStatus] = useState<AmbassadorStatus>(currentStatus);
  const [reason, setReason] = useState("");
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
      const response = await fetch(
        `/api/ambassadors/${ambassadorId}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organisationId,
            status,
            ...(reason.trim() ? { reason: reason.trim() } : {}),
          }),
        },
      );
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not update the status.");
        return;
      }
      setReason("");
      router.refresh();
    } catch {
      setError(
        "Could not update the status. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-wrap items-center gap-2"
    >
      <select
        aria-label="New status"
        value={status}
        onChange={(event) =>
          setStatus(event.target.value as AmbassadorStatus)
        }
        className="rounded-lg border border-border px-2 py-1 text-xs outline-none transition-colors focus:border-brand"
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      <input
        aria-label="Reason for the status change"
        type="text"
        maxLength={500}
        placeholder="Reason (recorded)"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        className="w-40 rounded-lg border border-border px-2 py-1 text-xs outline-none transition-colors focus:border-brand"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brand px-2.5 py-1 text-xs font-medium text-on-brand disabled:opacity-60"
      >
        {pending ? "Updating..." : "Update"}
      </button>
      {error ? <span className="text-xs text-error">{error}</span> : null}
    </form>
  );
}
