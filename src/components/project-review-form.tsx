"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  PROJECT_REVIEW_DECISIONS,
  type ProjectReviewAssistance,
  type ProjectReviewDecision,
} from "@/lib/projects";
import { selectClass } from "@/components/ui";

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
  const [assistance, setAssistance] =
    useState<ProjectReviewAssistance | null>(null);
  const [assistPending, setAssistPending] = useState(false);
  const [assistError, setAssistError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  async function handleAssist() {
    if (assistPending) return;
    setAssistPending(true);
    setAssistError(null);
    try {
      const response = await fetch(
        `/api/projects/${submissionId}/review-assist`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ organisationId }),
        },
      );
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setAssistError(
          body?.error ?? "Could not load review assistance. Try again.",
        );
        setAssistPending(false);
        return;
      }
      const body = (await response.json()) as {
        assistance: ProjectReviewAssistance;
      };
      setAssistance(body.assistance);
      setAssistPending(false);
    } catch {
      setAssistError(
        "Could not load review assistance. Check your connection and try again.",
      );
      setAssistPending(false);
    }
  }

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
          ...(assistance ? { prismPayload: assistance } : {}),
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
      setAssistance(null);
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
    "mt-1 w-full rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="rounded-lg border border-line bg-surface-subtle p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-ink">
              Review assistance
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Prism checks evidence completeness and drafts a classification.
              It never approves or rejects a project.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAssist}
            disabled={assistPending}
            className="min-h-11 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-muted disabled:opacity-60"
          >
            {assistPending ? "Checking..." : "Get review assistance"}
          </button>
        </div>
        {assistError ? (
          <p className="mt-3 rounded-md bg-error-bg px-3 py-2 text-sm text-error">
            {assistError}
          </p>
        ) : null}
        {assistance ? (
          <div className="mt-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-ink">
                Draft classification:{" "}
                {assistance.classification.replaceAll("_", " ")}
              </span>
              <span
                className={`inline-block rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${
                  assistance.liveModelCall
                    ? "border-brand/25 bg-brand-soft text-indigo"
                    : "border-border bg-surface-subtle text-muted"
                }`}
              >
                {assistance.liveModelCall
                  ? "Live Prism call"
                  : "Deterministic fallback"}
              </span>
            </div>
            <p className="text-xs text-muted">
              Suggested recommendation:{" "}
              {assistance.recommendation.replaceAll("_", " ")} · confidence{" "}
              {Math.round(assistance.confidence * 100)}% · model{" "}
              {assistance.modelId}
              {assistance.prismModelId
                ? ` · Prism ${assistance.prismModelId}`
                : ""}{" "}
              · rubric {assistance.rubricVersion}
            </p>
            <p className="text-sm text-ink">{assistance.summary}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Evidence rubric
                </p>
                <ul className="mt-1 space-y-1 text-xs text-ink">
                  {assistance.rubric.map((item) => (
                    <li key={item.key}>
                      {item.present ? "Present" : "Missing"} · {item.label} (
                      {item.weight}%)
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Flags
                </p>
                <ul className="mt-1 space-y-1 text-xs text-ink">
                  {assistance.flags.map((flag) => (
                    <li key={flag.question}>
                      {flag.question}{" "}
                      <span className="font-medium">{flag.answer}</span> (
                      {Math.round(flag.probability * 100)}%)
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="text-xs text-muted">
              Draft assistance only. A human reviewer makes the final decision.
            </p>
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="project-review-decision"
            className="block text-xs font-medium text-ink"
          >
            Decision
          </label>
          <select
            id="project-review-decision"
            value={decision}
            onChange={(event) =>
              setDecision(event.target.value as ProjectReviewDecision)
            }
            className={`mt-1 w-full ${selectClass}`}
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
            className="block text-xs font-medium text-ink"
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
        <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-md bg-success-bg px-3 py-2 text-sm text-success">
          {message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="min-h-11 rounded-lg bg-brand px-3 py-2 text-sm font-medium text-on-brand disabled:opacity-60"
      >
        {pending ? "Recording..." : "Record review"}
      </button>
    </form>
  );
}
