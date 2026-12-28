"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type Action =
  | "submit"
  | "approve"
  | "reject"
  | "request_changes"
  | "complete"
  | "cancel";

export default function EventWorkflowActions({
  eventId,
  organisationId,
  status,
  mode,
}: {
  eventId: string;
  organisationId: string;
  status: string;
  mode: "devrel" | "ambassador";
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Action | null>(null);
  const actionRef = useRef(false);

  async function run(action: Action) {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending(action);
    setError(null);
    try {
      const response = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          action,
          ...(reason.trim() ? { reason: reason.trim() } : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not update the event.");
        return;
      }
      setReason("");
      router.refresh();
    } catch {
      setError(
        "Could not update the event. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  const canSubmit = mode === "ambassador" && status === "draft";
  const canReview = mode === "devrel" && status === "submitted";
  const canComplete = mode === "devrel" && status === "approved";
  const canCancel =
    status === "draft" ||
    status === "submitted" ||
    status === "approved" ||
    status === "rejected";

  if (!canSubmit && !canReview && !canComplete && !canCancel) {
    return null;
  }

  const buttonClass =
    "min-h-11 rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-page disabled:opacity-60";
  const primaryClass =
    "min-h-11 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand disabled:opacity-60";

  return (
    <div className="space-y-3">
      {canReview || canComplete || canCancel ? (
        <div>
          <label
            htmlFor="workflow-reason"
            className="block text-xs font-medium text-ink"
          >
            Reason or note (recorded in the audit trail)
          </label>
          <input
            id="workflow-reason"
            type="text"
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="mt-1 w-full max-w-md rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
          />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {canSubmit ? (
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => run("submit")}
            className={primaryClass}
          >
            {pending === "submit" ? "Submitting..." : "Submit for review"}
          </button>
        ) : null}
        {canReview ? (
          <>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => run("approve")}
              className={primaryClass}
            >
              {pending === "approve" ? "Approving..." : "Approve event"}
            </button>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => run("request_changes")}
              className={buttonClass}
            >
              {pending === "request_changes"
                ? "Requesting changes..."
                : "Request changes"}
            </button>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => run("reject")}
              className={buttonClass}
            >
              {pending === "reject" ? "Rejecting..." : "Reject"}
            </button>
          </>
        ) : null}
        {canComplete ? (
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => run("complete")}
            className={primaryClass}
          >
            {pending === "complete" ? "Completing..." : "Mark completed"}
          </button>
        ) : null}
        {canCancel ? (
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => run("cancel")}
            className={buttonClass}
          >
            {pending === "cancel" ? "Cancelling..." : "Cancel event"}
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
