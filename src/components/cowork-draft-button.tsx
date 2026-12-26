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
          className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
        >
          {pending ? "CoWork is drafting..." : "Draft with CoWork"}
        </button>
        <span className="text-xs text-neutral-500">
          Uses your connected CoWork agent and this week&apos;s grounded JSON.
        </span>
      </div>

      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      {result ? (
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-neutral-900">
                CoWork draft
              </p>
              <ProvenanceBadge label="Live CoWork agent" tone="blue" />
            </div>
            <button
              type="button"
              onClick={() => void copyDraft()}
              className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
            >
              {copied ? "Copied" : "Copy draft"}
            </button>
          </div>
          <p className="mt-1 text-xs text-neutral-500">
            Agent {result.agentId} · session {result.sessionId} · generated{" "}
            {new Date(result.generatedAt).toLocaleString()}
          </p>
          <div className="mt-3 rounded-lg border border-neutral-200 bg-white p-3">
            <Markdown text={result.draft} />
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            Draft only. A person reviews and decides what to publish.
          </p>
        </div>
      ) : null}
    </div>
  );
}
