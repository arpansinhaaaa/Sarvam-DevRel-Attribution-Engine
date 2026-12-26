"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  PROJECT_REVIEW_DECISIONS,
  type ProjectReviewDecision,
} from "@/lib/projects";

const DECISION_LABELS: Record<ProjectReviewDecision, string> = {
  start_review: "Start review",
  approve: "Approve project",
  request_changes: "Request changes",
  reject: "Mark not eligible",
};

export default function ProjectReviewForm({
  submissionId,
  organisationId,
}: {
  submissionId: string;
  organisationId: string;
}) {
  const router = useRouter();
  const [decision, setDecision] = useState<ProjectReviewDecision>("start_review");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/projects/${submissionId}/review`, {
        method: "POST",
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
        setError(body?.error ?? "Could not record the review.");
        submittingRef.current = false;
        setPending(false);
        return;
      }
      setMessage("Review recorded.");
      setReason("");
      submittingRef.current = false;
      setPending(false);
      router.refresh();
    } catch {
      setError("Could not record the review. Check your connection and try again.");
      submittingRef.current = false;
      setPending(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="project-review-decision"
            className="block text-xs font-medium text-neutral-700"
          >
            Decision
          </label>
          <select
            id="project-review-decision"
            value={decision}
            onChange={(event) =>
              setDecision(event.target.value as ProjectReviewDecision)
            }
            className={inputClass}
          >
            {PROJECT_REVIEW_DECISIONS.map((value) => (
              <option key={value} value={value}>
                {DECISION_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label
            htmlFor="project-review-reason"
            className="block text-xs font-medium text-neutral-700"
          >
            Reason (optional)
          </label>
          <input
            id="project-review-reason"
            type="text"
            maxLength={500}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>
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
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Recording..." : "Record review"}
      </button>
    </form>
  );
}
