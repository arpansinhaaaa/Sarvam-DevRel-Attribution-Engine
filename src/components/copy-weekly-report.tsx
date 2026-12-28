"use client";

import { useState } from "react";

export default function CopyWeeklyReport({
  prompt,
  json,
}: {
  prompt: string;
  json: string;
}) {
  const [copied, setCopied] = useState<"prompt" | "json" | null>(null);

  async function copy(value: string, kind: "prompt" | "json") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => copy(prompt, "prompt")}
        className="min-h-11 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand"
      >
        {copied === "prompt" ? "Copied prompt" : "Copy CoWork prompt"}
      </button>
      <button
        type="button"
        onClick={() => copy(json, "json")}
        className="min-h-11 rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-page"
      >
        {copied === "json" ? "Copied JSON" : "Copy JSON data"}
      </button>
    </div>
  );
}
