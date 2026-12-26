"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";

const ACTIONS = [
  { value: "full_journey", label: "Full developer journey (9 events)" },
  { value: "account_created", label: "Developer account created" },
  { value: "api_key_created", label: "API key created" },
  { value: "first_api_call", label: "First successful API call" },
  { value: "api_call_failed", label: "Failed API call" },
  { value: "repeated_usage", label: "Repeated API usage" },
  { value: "project_created", label: "Project created" },
  { value: "developer_returned", label: "Developer returned" },
] as const;

type ActionResult = {
  participantId: string;
  accepted: number;
  duplicates: number;
  rejected: Array<{ eventId: string; reason: string }>;
  events: Array<{ eventId: string; eventName: string; occurredAt: string }>;
  projectSubmissionId: string | null;
};

export default function SimulatorPanel({
  organisationId,
  campaigns,
  sources,
  ambassadors,
  events,
}: {
  organisationId: string;
  campaigns: Array<{ id: string; name: string }>;
  sources: Array<{ id: string; campaignId: string; label: string }>;
  ambassadors: Array<{ id: string; displayName: string }>;
  events: Array<{ id: string; name: string; status: string }>;
}) {
  const router = useRouter();
  const [action, setAction] = useState<string>("full_journey");
  const [participantName, setParticipantName] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [campaignSourceId, setCampaignSourceId] = useState("");
  const [ambassadorId, setAmbassadorId] = useState("");
  const [eventRecordId, setEventRecordId] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  const filteredSources = useMemo(
    () =>
      campaignId
        ? sources.filter((source) => source.campaignId === campaignId)
        : sources,
    [campaignId, sources],
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setResult(null);
    const payload: Record<string, unknown> = { organisationId, action };
    if (participantName.trim()) {
      payload.participantName = participantName.trim();
    }
    if (campaignId) payload.campaignId = campaignId;
    if (campaignSourceId) payload.campaignSourceId = campaignSourceId;
    if (ambassadorId) payload.ambassadorId = ambassadorId;
    if (eventRecordId) payload.eventRecordId = eventRecordId;

    try {
      const response = await fetch("/api/simulator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not run the simulator.");
        return;
      }
      const body = (await response.json()) as ActionResult;
      setResult(body);
      router.refresh();
    } catch {
      setError(
        "Could not run the simulator. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900";
  const labelClass = "block text-xs font-medium text-neutral-700";

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="sim-action" className={labelClass}>
              Simulation
            </label>
            <select
              id="sim-action"
              value={action}
              onChange={(event) => setAction(event.target.value)}
              className={inputClass}
            >
              {ACTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="sim-name" className={labelClass}>
              Participant name (optional)
            </label>
            <input
              id="sim-name"
              type="text"
              maxLength={100}
              placeholder="Auto-generated demo developer"
              value={participantName}
              onChange={(event) => setParticipantName(event.target.value)}
              className={inputClass}
            />
          </div>
          {campaigns.length > 0 ? (
            <div>
              <label htmlFor="sim-campaign" className={labelClass}>
                Campaign (optional)
              </label>
              <select
                id="sim-campaign"
                value={campaignId}
                onChange={(event) => {
                  setCampaignId(event.target.value);
                  setCampaignSourceId("");
                }}
                className={inputClass}
              >
                <option value="">No campaign</option>
                {campaigns.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>
                    {campaign.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {filteredSources.length > 0 ? (
            <div>
              <label htmlFor="sim-source" className={labelClass}>
                Campaign source (optional)
              </label>
              <select
                id="sim-source"
                value={campaignSourceId}
                onChange={(event) => setCampaignSourceId(event.target.value)}
                className={inputClass}
              >
                <option value="">No source</option>
                {filteredSources.map((source) => (
                  <option key={source.id} value={source.id}>
                    {source.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {ambassadors.length > 0 ? (
            <div>
              <label htmlFor="sim-ambassador" className={labelClass}>
                Ambassador (optional)
              </label>
              <select
                id="sim-ambassador"
                value={ambassadorId}
                onChange={(event) => setAmbassadorId(event.target.value)}
                className={inputClass}
              >
                <option value="">No ambassador</option>
                {ambassadors.map((ambassador) => (
                  <option key={ambassador.id} value={ambassador.id}>
                    {ambassador.displayName}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {events.length > 0 ? (
            <div>
              <label htmlFor="sim-event" className={labelClass}>
                Event record (optional)
              </label>
              <select
                id="sim-event"
                value={eventRecordId}
                onChange={(event) => setEventRecordId(event.target.value)}
                className={inputClass}
              >
                <option value="">No event</option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name} ({event.status})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
        {error ? (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-neutral-900 px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
        >
          {pending ? "Simulating..." : "Run simulation"}
        </button>
      </form>

      {result ? (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm">
          <p className="font-medium text-neutral-900">
            Simulation complete · participant {result.participantId}
          </p>
          <p className="mt-1 text-neutral-700">
            {result.accepted} accepted, {result.duplicates} duplicates,{" "}
            {result.rejected.length} rejected.
          </p>
          {result.projectSubmissionId ? (
            <p className="mt-1 text-neutral-700">
              Demo project submission created: {result.projectSubmissionId}
            </p>
          ) : null}
          <ul className="mt-2 space-y-1 text-xs text-neutral-600">
            {result.events.map((event) => (
              <li key={event.eventId}>
                {event.eventName} · {event.occurredAt}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
