"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  SCORE_FACTOR_DEFINITIONS,
  type ScoreFactorKey,
} from "@/lib/scoring";

export default function ScoreConfigForm({
  organisationId,
  initialName,
  initialWeights,
  canConfigure,
}: {
  organisationId: string;
  initialName: string;
  initialWeights: Record<ScoreFactorKey, number>;
  canConfigure: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [weights, setWeights] =
    useState<Record<ScoreFactorKey, number>>(initialWeights);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  if (!canConfigure) {
    return (
      <p className="text-sm text-ink-muted">
        Only organisation owners and admins can change score weights.
      </p>
    );
  }

  const total = SCORE_FACTOR_DEFINITIONS.reduce(
    (sum, factor) => sum + (weights[factor.key] ?? 0),
    0,
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/hub/scores/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, name, weights }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not save the score weights.");
        return;
      }
      setMessage("Score weights saved. New scores use these weights.");
      router.refresh();
    } catch {
      setError(
        "Could not save the score weights. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="max-w-sm">
        <label
          htmlFor="score-config-name"
          className="block text-xs font-medium text-ink"
        >
          Configuration name
        </label>
        <input
          id="score-config-name"
          type="text"
          aria-describedby={error ? "score-config-error" : undefined}
          aria-invalid={error ? true : undefined}
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          className="mt-1 w-full rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Score factors</caption>
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">Factor</th>
              <th scope="col" className="py-2 pr-4 font-medium">What it measures</th>
              <th scope="col" className="py-2 text-right font-medium">Weight</th>
            </tr>
          </thead>
          <tbody>
            {SCORE_FACTOR_DEFINITIONS.map((factor) => (
              <tr key={factor.key} className="border-b border-line">
                <td className="py-2 pr-4 font-medium text-ink">
                  {factor.label}
                </td>
                <td className="py-2 pr-4 text-ink-muted">
                  {factor.description}
                </td>
                <td className="py-2 text-right">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    aria-label={`${factor.label} weight`}
                    value={weights[factor.key]}
                    onChange={(event) =>
                      setWeights((current) => ({
                        ...current,
                        [factor.key]: Number(event.target.value),
                      }))
                    }
                    className="w-20 rounded-lg border border-border px-2 py-1 text-right text-sm tabular-nums outline-none transition-colors focus:border-brand"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">
        Current total: {total}. Weights are normalised to 100 when saved.
      </p>
      {error ? (
        <p
          id="score-config-error"
          role="alert"
          className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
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
        className="min-h-11 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save weights"}
      </button>
    </form>
  );
}
