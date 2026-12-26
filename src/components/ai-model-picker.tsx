"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export type AiModelOption = {
  id: string;
  label: string;
  access: string;
  notes: string;
};

export default function AiModelPicker({
  organisationId,
  initialPrimary,
  initialFallback,
  canConfigure,
  models,
}: {
  organisationId: string;
  initialPrimary: string;
  initialFallback: string;
  canConfigure: boolean;
  models: AiModelOption[];
}) {
  const router = useRouter();
  const [primary, setPrimary] = useState(initialPrimary);
  const [fallback, setFallback] = useState(initialFallback);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const submittingRef = useRef(false);

  if (!canConfigure) {
    return (
      <p className="text-sm text-neutral-600">
        Only organisation owners and admins can change AI models. Current
        primary: <span className="font-medium text-neutral-900">{initialPrimary}</span>.
        Fallback: <span className="font-medium text-neutral-900">{initialFallback}</span>.
      </p>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/settings/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          primaryChatModel: primary,
          fallbackChatModel: fallback,
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not save the AI model settings.");
        return;
      }
      setMessage("AI model settings saved.");
      router.refresh();
    } catch {
      setError(
        "Could not save the AI model settings. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  const selectClass =
    "mt-1 w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="ai-primary-model"
            className="block text-xs font-medium text-neutral-700"
          >
            Primary chat model
          </label>
          <select
            id="ai-primary-model"
            value={primary}
            onChange={(event) => setPrimary(event.target.value)}
            className={selectClass}
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label} ({model.id})
                {model.access === "provisioned" ? " - needs access" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-neutral-500">
            {models.find((model) => model.id === primary)?.notes}
          </p>
        </div>
        <div>
          <label
            htmlFor="ai-fallback-model"
            className="block text-xs font-medium text-neutral-700"
          >
            Fallback chat model
          </label>
          <select
            id="ai-fallback-model"
            value={fallback}
            onChange={(event) => setFallback(event.target.value)}
            className={selectClass}
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label} ({model.id})
                {model.access === "provisioned" ? " - needs access" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-neutral-500">
            Used when the primary model fails or is slow.
          </p>
        </div>
      </div>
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
        {pending ? "Saving..." : "Save AI models"}
      </button>
    </form>
  );
}
