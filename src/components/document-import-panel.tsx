"use client";

import { useRef, useState } from "react";
import {
  Alert,
  buttonPrimary,
  ProvenanceBadge,
} from "@/components/ui";
import { SARVAM_LANGUAGES } from "@/lib/sarvam/languages";

type DocumentParseResult = {
  filename: string;
  kind: string;
  text: string;
  summary: string;
  model: string;
  jobId: string | null;
  liveModelCall: boolean;
};

export default function DocumentImportPanel({
  organisationId,
}: {
  organisationId: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState("en-IN");
  const [result, setResult] = useState<DocumentParseResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  async function parse() {
    if (!file) {
      setError("Choose a CSV, image, PDF or text file.");
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file, file.name);
      form.append("filename", file.name);
      form.append("organisationId", organisationId);
      form.append("language", language);
      form.append("summarize", "true");
      const response = await fetch("/api/documents/parse", {
        method: "POST",
        body: form,
      });
      const body = (await response.json().catch(() => null)) as
        | (DocumentParseResult & { error?: string })
        | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not read the document.");
        return;
      }
      setResult(body);
    } catch {
      setError(
        "Could not read the document. Check your connection and try again.",
      );
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            File
          </span>
          <input
            type="file"
            accept=".csv,.pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Document language
          </span>
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
          >
            {SARVAM_LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void parse()}
          disabled={pending || !file}
          className={buttonPrimary}
        >
          {pending ? "Reading..." : "Read document"}
        </button>
        <span className="text-xs text-ink-muted">
          CSV and text are read locally. Images and PDFs use Document AI
          (Sarvam Vision).
        </span>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      {result ? (
        <div className="space-y-3 rounded-card border border-border bg-surface-muted/60 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-ink">{result.filename}</p>
            <ProvenanceBadge label={result.kind} tone="blue" />
            <ProvenanceBadge label={result.model} tone="neutral" />
            {result.jobId ? (
              <ProvenanceBadge
                label={`job ${result.jobId.slice(0, 8)}`}
                tone="neutral"
              />
            ) : null}
          </div>
          {result.summary ? (
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
                Summary
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-ink">
                {result.summary}
              </p>
            </div>
          ) : null}
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
              Extracted text
            </p>
            <pre className="mt-1 max-h-80 overflow-auto whitespace-pre-wrap rounded-control border border-border bg-surface p-3 text-xs text-ink">
              {result.text || "(no text extracted)"}
            </pre>
          </div>
        </div>
      ) : null}
    </div>
  );
}
