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
      <p className="text-sm text-neutral-600">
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
          className="block text-xs font-medium text-neutral-700"
        >
          Configuration name
        </label>
        <input
          id="score-config-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
              <th className="py-2 pr-4 font-medium">Factor</th>
              <th className="py-2 pr-4 font-medium">What it measures</th>
              <th className="py-2 text-right font-medium">Weight</th>
            </tr>
          </thead>
          <tbody>
            {SCORE_FACTOR_DEFINITIONS.map((factor) => (
              <tr key={factor.key} className="border-b border-neutral-100">
                <td className="py-2 pr-4 font-medium text-neutral-900">
                  {factor.label}
                </td>
                <td className="py-2 pr-4 text-neutral-600">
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
                    className="w-20 rounded-lg border border-neutral-300 px-2 py-1 text-right text-sm tabular-nums outline-none transition-colors focus:border-neutral-900"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-neutral-500">
        Current total: {total}. Weights are normalised to 100 when saved.
      </p>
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
        className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Saving..." : "Save weights"}
      </button>
    </form>
  );
}
