"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type Decision = "approve" | "request_changes" | "reject";

export default function EventReportReviewActions({
  eventId,
  organisationId,
}: {
  eventId: string;
  organisationId: string;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Decision | null>(null);
  const actionRef = useRef(false);

  async function run(decision: Decision) {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending(decision);
    setError(null);
    try {
      const response = await fetch(`/api/events/${eventId}/report`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          decision,
          ...(reason.trim() ? { reason: reason.trim() } : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not review the report.");
        return;
      }
      setReason("");
      router.refresh();
    } catch {
      setError(
        "Could not review the report. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor="report-review-reason"
          className="block text-xs font-medium text-ink"
        >
          Decision note (recorded in the audit trail)
        </label>
        <input
          id="report-review-reason"
          type="text"
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="mt-1 w-full max-w-md rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending !== null}
          onClick={() => run("approve")}
          className="min-h-11 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand disabled:opacity-60"
        >
          {pending === "approve" ? "Approving..." : "Approve report"}
        </button>
        <button
          type="button"
          disabled={pending !== null}
          onClick={() => run("request_changes")}
          className="min-h-11 rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-page disabled:opacity-60"
        >
          {pending === "request_changes"
            ? "Requesting changes..."
            : "Request changes"}
        </button>
        <button
          type="button"
          disabled={pending !== null}
          onClick={() => run("reject")}
          className="min-h-11 rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-page disabled:opacity-60"
        >
          {pending === "reject" ? "Rejecting..." : "Reject report"}
        </button>
      </div>
      {error ? (
        <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
