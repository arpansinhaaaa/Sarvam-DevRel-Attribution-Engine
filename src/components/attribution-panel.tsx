"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AttributionModel } from "@/lib/campaigns";

type Summary = {
  model: AttributionModel;
  conversionWindowDays: number;
  totalConversions: number;
  attributed: number;
  unattributed: number;
};

export default function AttributionPanel({
  organisationId,
  campaignId,
  defaultWindowDays = 30,
}: {
  organisationId: string;
  campaignId?: string;
  defaultWindowDays?: number;
}) {
  const router = useRouter();
  const [windowDays, setWindowDays] = useState(String(defaultWindowDays));
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<AttributionModel | null>(null);

  async function calculate(model: AttributionModel) {
    setPending(model);
    setError(null);
    const response = await fetch("/api/attribution", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        organisationId,
        ...(campaignId ? { campaignId } : {}),
        model,
        conversionWindowDays: Number.parseInt(windowDays || "30", 10),
      }),
    });
    setPending(null);
    if (!response.ok) {
      const body = (await response
        .json()
        .catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Could not calculate attribution.");
      return;
    }
    const body = (await response.json()) as { summary: Summary };
    setSummary(body.summary);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label
            htmlFor="attribution-window"
            className="block text-xs font-medium text-ink"
          >
            Conversion window (days)
          </label>
          <input
            id="attribution-window"
            type="number"
            min={1}
            max={365}
            value={windowDays}
            onChange={(event) => setWindowDays(event.target.value)}
            className="mt-1 w-28 rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
          />
        </div>
        <button
          type="button"
          disabled={pending !== null}
          onClick={() => calculate("first_touch")}
          className="min-h-11 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand disabled:opacity-60"
        >
          {pending === "first_touch"
            ? "Calculating..."
            : "Calculate first-touch"}
        </button>
        <button
          type="button"
          disabled={pending !== null}
          onClick={() => calculate("last_touch")}
          className="min-h-11 rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-page disabled:opacity-60"
        >
          {pending === "last_touch"
            ? "Calculating..."
            : "Calculate last-touch"}
        </button>
      </div>
      {error ? (
        <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
          {error}
        </p>
      ) : null}
      {summary ? (
        <div className="rounded-lg border border-border bg-surface-subtle p-4 text-sm">
          <p className="font-medium text-ink">
            {summary.model === "first_touch" ? "First-touch" : "Last-touch"}{" "}
            attribution · {summary.conversionWindowDays}-day window
          </p>
          <p className="mt-1 text-ink-muted">
            {summary.attributed} attributed, {summary.unattributed}{" "}
            unattributed, {summary.totalConversions} total conversions.
          </p>
          <p className="mt-2 text-xs text-muted">
            Attribution is descriptive, not causal. Unattributed outcomes stay
            unattributed instead of being forced onto a source.
          </p>
        </div>
      ) : null}
    </div>
  );
}
