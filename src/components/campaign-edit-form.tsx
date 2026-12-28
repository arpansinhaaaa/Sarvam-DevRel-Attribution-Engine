"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import VoiceNoteButton from "@/components/voice-note-button";
import { CAMPAIGN_STATUSES, CAMPAIGN_TYPES } from "@/lib/campaigns";
import { isoToIstLocalInput, istLocalInputToIso } from "@/lib/format";
import { selectClass } from "@/components/ui";

export default function CampaignEditForm({
  campaignId,
  organisationId,
  activationDefinitions,
  initial,
}: {
  campaignId: string;
  organisationId: string;
  activationDefinitions: Array<{ id: string; name: string }>;
  initial: {
    name: string;
    campaignType: string;
    description: string | null;
    objective: string | null;
    status: string;
    startsAt: Date | null;
    endsAt: Date | null;
    targetGeography: string | null;
    budgetAmount: string | null;
    conversionWindowDays: number;
    activationDefinitionId: string | null;
  };
}) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [campaignType, setCampaignType] = useState(initial.campaignType);
  const [activationDefinitionId, setActivationDefinitionId] = useState(
    initial.activationDefinitionId ?? "",
  );
  const [description, setDescription] = useState(initial.description ?? "");
  const [objective, setObjective] = useState(initial.objective ?? "");
  const [status, setStatus] = useState(initial.status);
  const [startsAt, setStartsAt] = useState(
    isoToIstLocalInput(initial.startsAt),
  );
  const [endsAt, setEndsAt] = useState(isoToIstLocalInput(initial.endsAt));
  const [targetGeography, setTargetGeography] = useState(
    initial.targetGeography ?? "",
  );
  const [budgetAmount, setBudgetAmount] = useState(initial.budgetAmount ?? "");
  const [conversionWindowDays, setConversionWindowDays] = useState(
    String(initial.conversionWindowDays),
  );
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/campaigns/${campaignId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          name,
          campaignType,
          description: description.trim() || null,
          objective: objective.trim() || null,
          status,
          startsAt: istLocalInputToIso(startsAt),
          endsAt: istLocalInputToIso(endsAt),
          targetGeography: targetGeography.trim() || null,
          budgetAmount: budgetAmount.trim() || null,
          conversionWindowDays: Number.parseInt(conversionWindowDays || "30", 10),
          activationDefinitionId: activationDefinitionId || null,
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not update the campaign.");
        return;
      }
      setMessage("Campaign updated.");
      router.refresh();
    } catch {
      setError(
        "Could not update the campaign. Check your connection and try again.",
      );
    } finally {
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
        Edit campaign
      </summary>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="edit-campaign-name" className={labelClass}>
              Campaign name
            </label>
            <input
              id="edit-campaign-name"
              type="text"
              required
              minLength={2}
              maxLength={150}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="edit-campaign-type" className={labelClass}>
              Campaign type
            </label>
            <select
              id="edit-campaign-type"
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
            <label htmlFor="edit-campaign-activation" className={labelClass}>
              Activation definition
            </label>
            <select
              id="edit-campaign-activation"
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
            <label htmlFor="edit-campaign-status" className={labelClass}>
              Status
            </label>
            <select
              id="edit-campaign-status"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={`mt-1 w-full ${selectClass}`}
            >
              {CAMPAIGN_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="edit-campaign-start" className={labelClass}>
              Starts (IST)
            </label>
            <input
              id="edit-campaign-start"
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="edit-campaign-end" className={labelClass}>
              Ends (IST)
            </label>
            <input
              id="edit-campaign-end"
              type="datetime-local"
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="edit-campaign-geography" className={labelClass}>
              Target geography (India)
            </label>
            <input
              id="edit-campaign-geography"
              type="text"
              maxLength={200}
              value={targetGeography}
              onChange={(event) => setTargetGeography(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="edit-campaign-budget" className={labelClass}>
              Budget in INR (optional)
            </label>
            <input
              id="edit-campaign-budget"
              type="text"
              inputMode="decimal"
              maxLength={20}
              value={budgetAmount}
              onChange={(event) => setBudgetAmount(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="edit-campaign-window" className={labelClass}>
              Conversion window (days)
            </label>
            <input
              id="edit-campaign-window"
              type="number"
              min={1}
              max={365}
              value={conversionWindowDays}
              onChange={(event) => setConversionWindowDays(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="edit-campaign-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="edit-campaign-description"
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
            <label htmlFor="edit-campaign-objective" className={labelClass}>
              Objective
            </label>
            <textarea
              id="edit-campaign-objective"
              rows={2}
              maxLength={2000}
              value={objective}
              onChange={(event) => setObjective(event.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        {error ? (
          <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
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
          className="min-h-11 rounded-lg bg-brand px-3 py-2 text-sm font-medium text-on-brand disabled:opacity-60"
        >
          {pending ? "Saving..." : "Save changes"}
        </button>
      </form>
    </details>
  );
}
