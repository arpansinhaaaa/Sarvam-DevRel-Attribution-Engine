"use client";

import { useRef, useState } from "react";
import {
  Alert,
  buttonPrimary,
  buttonSecondary,
  ProvenanceBadge,
} from "@/components/ui";
import Markdown from "@/components/markdown";
import {
  CONTENT_FORMATS,
  CONTENT_TONES,
  type ContentFormat,
  type ContentTone,
} from "@/lib/sarvam/content-studio";
import { SARVAM_LANGUAGES } from "@/lib/sarvam/languages";

type ContentStudioResult = {
  title: string;
  draft: string;
  format: ContentFormat;
  tone: ContentTone;
  language: string;
  languageLabel: string;
  modelId: string;
  liveModelCall: boolean;
  translated: boolean;
  caveats: string[];
};

export default function ContentStudioPanel({
  organisationId,
}: {
  organisationId: string;
}) {
  const [brief, setBrief] = useState("");
  const [format, setFormat] = useState<ContentFormat>("blog_post");
  const [tone, setTone] = useState<ContentTone>("professional");
  const [language, setLanguage] = useState("en-IN");
  const [audience, setAudience] = useState("");
  const [result, setResult] = useState<ContentStudioResult | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  async function generate() {
    const trimmed = brief.trim();
    if (trimmed.length < 10) {
      setError("Add a brief with at least 10 characters.");
      return;
    }
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/content-studio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          brief: trimmed,
          format,
          tone,
          language,
          audience: audience.trim() || undefined,
        }),
      });
      const body = (await response.json().catch(() => null)) as
        | (ContentStudioResult & { error?: string })
        | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not draft the content.");
        return;
      }
      setResult(body);
    } catch {
      setError(
        "Could not draft the content. Check your connection and try again.",
      );
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  async function copy() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.draft);
    } catch {
      // Clipboard may be unavailable; the draft is still on screen.
    }
  }

  return (
    <div className="space-y-4">
      <label className="block text-sm">
        <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
          Brief
        </span>
        <textarea
          value={brief}
          onChange={(event) => setBrief(event.target.value)}
          rows={4}
          maxLength={4000}
          placeholder="What should the content say? Include the event, audience and call to action."
          className="w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-sm"
        />
      </label>

      <div className="grid gap-3 sm:grid-cols-4">
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Format
          </span>
          <select
            value={format}
            onChange={(event) => setFormat(event.target.value as ContentFormat)}
            className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
          >
            {CONTENT_FORMATS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Tone
          </span>
          <select
            value={tone}
            onChange={(event) => setTone(event.target.value as ContentTone)}
            className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
          >
            {CONTENT_TONES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Language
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
        <label className="text-sm">
          <span className="mb-1 block text-xs font-medium uppercase tracking-wider text-ink-muted">
            Audience
          </span>
          <input
            value={audience}
            onChange={(event) => setAudience(event.target.value)}
            maxLength={200}
            placeholder="Developers, ambassadors..."
            className="w-full rounded-control border border-border-strong bg-surface px-2 py-1.5 text-sm"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void generate()}
          disabled={pending}
          className={buttonPrimary}
        >
          {pending ? "Drafting..." : "Draft content"}
        </button>
        <span className="text-xs text-ink-muted">
          Drafts are AI-generated. A person reviews before publishing.
        </span>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      {result ? (
        <div className="space-y-3 rounded-card border border-border bg-surface-muted/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-ink">{result.title}</p>
              <ProvenanceBadge
                label={
                  result.liveModelCall
                    ? `live · ${result.modelId}`
                    : "deterministic fallback"
                }
                tone={result.liveModelCall ? "green" : "amber"}
              />
              <ProvenanceBadge label={result.languageLabel} tone="blue" />
              {result.translated ? (
                <ProvenanceBadge label="translated" tone="blue" />
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => void copy()}
              className={buttonSecondary}
            >
              Copy
            </button>
          </div>
          <div className="max-h-96 overflow-auto rounded-control border border-border bg-surface p-3">
            <Markdown text={result.draft} />
          </div>
          {result.caveats.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-xs text-ink-muted">
              {result.caveats.map((caveat) => (
                <li key={caveat}>{caveat}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
