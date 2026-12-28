"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import VoiceNoteButton from "@/components/voice-note-button";
import { CAMPAIGN_TYPES } from "@/lib/campaigns";
import { istLocalInputToIso } from "@/lib/format";
import { selectClass } from "@/components/ui";

export default function CreateCampaignForm({
  organisationId,
  activationDefinitions,
}: {
  organisationId: string;
  activationDefinitions: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [campaignType, setCampaignType] = useState("workshop_series");
  const [activationDefinitionId, setActivationDefinitionId] = useState("");
  const [description, setDescription] = useState("");
  const [objective, setObjective] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [targetGeography, setTargetGeography] = useState("");
  const [budgetAmount, setBudgetAmount] = useState("");
  const [conversionWindowDays, setConversionWindowDays] = useState("30");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    const payload: Record<string, unknown> = {
      organisationId,
      name,
      campaignType,
      conversionWindowDays: Number.parseInt(conversionWindowDays || "30", 10),
    };
    if (description.trim()) payload.description = description.trim();
    if (objective.trim()) payload.objective = objective.trim();
    const startsIso = istLocalInputToIso(startsAt);
    const endsIso = istLocalInputToIso(endsAt);
    if (startsIso) payload.startsAt = startsIso;
    if (endsIso) payload.endsAt = endsIso;
    if (targetGeography.trim()) {
      payload.targetGeography = targetGeography.trim();
    }
    if (budgetAmount.trim()) payload.budgetAmount = budgetAmount.trim();
    if (activationDefinitionId) {
      payload.activationDefinitionId = activationDefinitionId;
    }

    try {
      const response = await fetch("/api/campaigns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not create the campaign.");
        submittingRef.current = false;
        setPending(false);
        return;
      }
      const body = (await response.json()) as { id: string };
      // Keep the button disabled until navigation finishes so a slow
      // transition cannot trigger a second create request.
      router.push(`/app/campaigns/${body.id}`);
      router.refresh();
    } catch {
      setError("Could not create the campaign. Check your connection and try again.");
      submittingRef.current = false;
      setPending(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand";
  const labelClass = "block text-xs font-medium text-ink";

  return (
    <details className="rounded-xl border border-border bg-surface p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-ink hover:text-ink-muted">
        Create campaign
      </summary>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="campaign-name" className={labelClass}>
              Campaign name
            </label>
            <input
              id="campaign-name"
              type="text"
              required
              minLength={2}
              maxLength={150}
              aria-describedby={error ? "campaign-error" : undefined}
              aria-invalid={error ? true : undefined}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="campaign-type" className={labelClass}>
              Campaign type
            </label>
            <select
              id="campaign-type"
              value={campaignType}
              onChange={(event) => setCampaignType(event.target.value)}
              className={`mt-1 w-full ${selectClass}`}
            >
              {CAMPAIGN_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="campaign-activation" className={labelClass}>
              Activation definition
            </label>
            <select
              id="campaign-activation"
              value={activationDefinitionId}
              onChange={(event) =>
                setActivationDefinitionId(event.target.value)
              }
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="">Organisation default</option>
              {activationDefinitions.map((definition) => (
                <option key={definition.id} value={definition.id}>
                  {definition.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="campaign-window" className={labelClass}>
              Conversion window (days)
            </label>
            <input
              id="campaign-window"
              type="number"
              min={1}
              max={365}
              value={conversionWindowDays}
              onChange={(event) => setConversionWindowDays(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="campaign-start" className={labelClass}>
              Starts (IST)
            </label>
            <input
              id="campaign-start"
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="campaign-end" className={labelClass}>
              Ends (IST)
            </label>
            <input
              id="campaign-end"
              type="datetime-local"
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="campaign-geography" className={labelClass}>
              Target geography (India)
            </label>
            <input
              id="campaign-geography"
              type="text"
              maxLength={200}
              placeholder="e.g. Karnataka, Maharashtra"
              value={targetGeography}
              onChange={(event) => setTargetGeography(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="campaign-budget" className={labelClass}>
              Budget in INR (optional)
            </label>
            <input
              id="campaign-budget"
              type="text"
              inputMode="decimal"
              maxLength={20}
              placeholder="e.g. 50000"
              value={budgetAmount}
              onChange={(event) => setBudgetAmount(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="campaign-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="campaign-description"
              rows={2}
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={inputClass}
            />
            <VoiceNoteButton
              organisationId={organisationId}
              onTranscript={(text) =>
                setDescription((current) =>
                  current.trim() ? `${current.trim()} ${text}` : text,
                )
              }
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="campaign-objective" className={labelClass}>
              Objective
            </label>
            <textarea
              id="campaign-objective"
              rows={2}
              maxLength={2000}
              value={objective}
              onChange={(event) => setObjective(event.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        {error ? (
          <p
            id="campaign-error"
            role="alert"
            className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
          >
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-lg bg-brand px-3 py-2 text-sm font-medium text-on-brand disabled:opacity-60"
        >
          {pending ? "Creating campaign..." : "Create campaign"}
        </button>
      </form>
    </details>
  );
}
