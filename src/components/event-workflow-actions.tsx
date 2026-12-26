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
    "rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100 disabled:opacity-60";
  const primaryClass =
    "rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60";

  return (
    <div className="space-y-3">
      {canReview || canComplete || canCancel ? (
        <div>
          <label
            htmlFor="workflow-reason"
            className="block text-xs font-medium text-neutral-700"
          >
            Reason or note (recorded in the audit trail)
          </label>
          <input
            id="workflow-reason"
            type="text"
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="mt-1 w-full max-w-md rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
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
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
