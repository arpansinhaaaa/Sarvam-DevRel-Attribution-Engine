"use client";

import { useRef, useState } from "react";
import { ProvenanceBadge } from "@/components/ui";
import Markdown from "@/components/markdown";

type CoworkDraft = {
  draft: string;
  agentId: string;
  sessionId: string;
  generatedAt: string;
};

export default function CoworkDraftButton({
  organisationId,
}: {
  organisationId: string;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CoworkDraft | null>(null);
  const [copied, setCopied] = useState(false);
  const actionRef = useRef(false);

  async function draft() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending(true);
    setError(null);
    setCopied(false);
    try {
      const response = await fetch("/api/cowork/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not draft the weekly report with CoWork.");
        return;
      }
      const body = (await response.json()) as CoworkDraft;
      setResult(body);
    } catch {
      setError(
        "Could not draft the weekly report with CoWork. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(false);
    }
  }

  async function copyDraft() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the draft text and copy it manually.");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void draft()}
          disabled={pending}
          className="min-h-11 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand disabled:opacity-60"
        >
          {pending ? "CoWork is drafting..." : "Draft with CoWork"}
        </button>
        <span className="text-xs text-muted">
          Uses your connected CoWork agent and this week&apos;s grounded JSON.
        </span>
      </div>

      {error ? (
        <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="rounded-lg border border-border bg-surface-subtle p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-ink">
                CoWork draft
              </p>
              <ProvenanceBadge label="Live CoWork agent" tone="blue" />
            </div>
            <button
              type="button"
              onClick={() => void copyDraft()}
              className="min-h-11 rounded-lg border border-border-strong px-2.5 py-1 text-xs font-medium text-ink hover:bg-page"
            >
              {copied ? "Copied" : "Copy draft"}
            </button>
          </div>
          <p className="mt-1 text-xs text-muted">
            Agent {result.agentId} · session {result.sessionId} · generated{" "}
            {new Date(result.generatedAt).toLocaleString()}
          </p>
          <div className="mt-3 rounded-lg border border-border bg-surface p-3">
            <Markdown text={result.draft} />
          </div>
          <p className="mt-2 text-xs text-muted">
            Draft only. A person reviews and decides what to publish.
          </p>
        </div>
      ) : null}
    </div>
  );
}
