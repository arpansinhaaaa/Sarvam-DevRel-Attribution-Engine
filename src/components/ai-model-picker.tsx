"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { buttonPrimary, selectClass } from "@/components/ui";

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
      <p className="text-sm text-muted">
        Only organisation owners and admins can change AI models. Current
        primary: <span className="font-medium text-ink">{initialPrimary}</span>.
        Fallback: <span className="font-medium text-ink">{initialFallback}</span>.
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

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor="ai-primary-model"
            className="block text-xs font-medium text-ink"
          >
            Primary chat model
          </label>
          <select
            id="ai-primary-model"
            value={primary}
            onChange={(event) => setPrimary(event.target.value)}
            className={`mt-1 ${selectClass}`}
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label} ({model.id})
                {model.access === "provisioned" ? " - needs access" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">
            {models.find((model) => model.id === primary)?.notes}
          </p>
        </div>
        <div className="min-w-0">
          <label
            htmlFor="ai-fallback-model"
            className="block text-xs font-medium text-ink"
          >
            Fallback chat model
          </label>
          <select
            id="ai-fallback-model"
            value={fallback}
            onChange={(event) => setFallback(event.target.value)}
            className={`mt-1 ${selectClass}`}
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label} ({model.id})
                {model.access === "provisioned" ? " - needs access" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted">
            Used when the primary model fails or is slow.
          </p>
        </div>
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-control border border-error/25 bg-error-bg px-3 py-2 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p
          role="status"
          className="rounded-control border border-success/25 bg-success-bg px-3 py-2 text-sm text-success"
        >
          {message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className={buttonPrimary}
      >
        {pending ? "Saving..." : "Save AI models"}
      </button>
    </form>
  );
}
