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
        className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
      >
        {copied === "prompt" ? "Copied prompt" : "Copy CoWork prompt"}
      </button>
      <button
        type="button"
        onClick={() => copy(json, "json")}
        className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
      >
        {copied === "json" ? "Copied JSON" : "Copy JSON data"}
      </button>
    </div>
  );
}
