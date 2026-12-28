"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { EVENT_TYPES } from "@/lib/events";
import { istLocalInputToIso } from "@/lib/format";
import type {
  AmbassadorOption,
  CampaignOption,
  CityOption,
  CollegeOption,
  StateOption,
} from "@/db/services/geography";
import { selectClass } from "@/components/ui";

export default function CreateEventForm({
  organisationId,
  mode,
  states,
  cities,
  colleges,
  campaigns,
  ambassadors,
}: {
  organisationId: string;
  mode: "devrel" | "ambassador";
  states: StateOption[];
  cities: CityOption[];
  colleges: CollegeOption[];
  campaigns: CampaignOption[];
  ambassadors: AmbassadorOption[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [eventType, setEventType] = useState<string>("workshop");
  const [format, setFormat] = useState<"online" | "offline" | "hybrid">(
    "offline",
  );
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [stateId, setStateId] = useState("");
  const [cityId, setCityId] = useState("");
  const [collegeId, setCollegeId] = useState("");
  const [venue, setVenue] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [primaryAmbassadorId, setPrimaryAmbassadorId] = useState("");
  const [description, setDescription] = useState("");
  const [objectives, setObjectives] = useState("");
  const [registrationUrl, setRegistrationUrl] = useState("");
  const [capacity, setCapacity] = useState("");
  const [asDraft, setAsDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  const filteredCities = useMemo(
    () => (stateId ? cities.filter((city) => city.stateId === stateId) : cities),
    [cities, stateId],
  );
  const filteredColleges = useMemo(
    () =>
      colleges.filter((college) => {
        if (cityId) return college.cityId === cityId;
        if (stateId) return college.stateId === stateId;
        return true;
      }),
    [colleges, cityId, stateId],
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);

    const payload: Record<string, unknown> = {
      organisationId,
      name,
      eventType,
      format,
    };
    if (description.trim()) payload.description = description.trim();
    if (objectives.trim()) payload.objectives = objectives.trim();
    if (campaignId) payload.campaignId = campaignId;
    if (stateId) payload.stateId = stateId;
    if (cityId) payload.cityId = cityId;
    if (collegeId) payload.collegeId = collegeId;
    if (venue.trim()) payload.venue = venue.trim();
    const startsIso = istLocalInputToIso(startsAt);
    const endsIso = istLocalInputToIso(endsAt);
    if (startsIso) payload.startsAt = startsIso;
    if (endsIso) payload.endsAt = endsIso;
    if (registrationUrl.trim()) payload.registrationUrl = registrationUrl.trim();
    if (capacity.trim()) payload.capacity = Number.parseInt(capacity, 10);
    if (mode === "devrel") {
      if (primaryAmbassadorId) {
        payload.primaryAmbassadorId = primaryAmbassadorId;
      }
      if (asDraft) payload.asDraft = true;
    }

    try {
      const response = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not create the event.");
        submittingRef.current = false;
        setPending(false);
        return;
      }
      const body = (await response.json()) as { id: string };
      const base = mode === "devrel" ? "/app/events" : "/ambassador/events";
      // Keep the button disabled until navigation finishes so a slow
      // transition cannot trigger a second create request.
      router.push(`${base}/${body.id}`);
      router.refresh();
    } catch {
      setError("Could not create the event. Check your connection and try again.");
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
        Create event
      </summary>
      <p className="mt-2 text-sm text-ink-muted">
        {mode === "devrel"
          ? "DevRel-created events skip ambassador submission and start approved unless you save a draft."
          : "Your event starts as a draft. Submit it for DevRel review when it is ready."}
      </p>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="event-name" className={labelClass}>
              Event name
            </label>
            <input
              id="event-name"
              type="text"
              required
              minLength={2}
              maxLength={150}
              aria-describedby={error ? "event-error" : undefined}
              aria-invalid={error ? true : undefined}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="event-type" className={labelClass}>
              Event type
            </label>
            <select
              id="event-type"
              value={eventType}
              onChange={(event) => setEventType(event.target.value)}
              className={`mt-1 w-full ${selectClass}`}
            >
              {EVENT_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="event-format" className={labelClass}>
              Format
            </label>
            <select
              id="event-format"
              value={format}
              onChange={(event) =>
                setFormat(event.target.value as "online" | "offline" | "hybrid")
              }
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="offline">Offline</option>
              <option value="online">Online</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </div>
          <div>
            <label htmlFor="event-start" className={labelClass}>
              Starts (IST)
            </label>
            <input
              id="event-start"
              type="datetime-local"
              value={startsAt}
              onChange={(event) => setStartsAt(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="event-end" className={labelClass}>
              Ends (IST)
            </label>
            <input
              id="event-end"
              type="datetime-local"
              value={endsAt}
              onChange={(event) => setEndsAt(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="event-state" className={labelClass}>
              State / UT
            </label>
            <select
              id="event-state"
              value={stateId}
              onChange={(event) => {
                setStateId(event.target.value);
                setCityId("");
                setCollegeId("");
              }}
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="">Not specified</option>
              {states.map((state) => (
                <option key={state.id} value={state.id}>
                  {state.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="event-city" className={labelClass}>
              City
            </label>
            <select
              id="event-city"
              value={cityId}
              onChange={(event) => {
                setCityId(event.target.value);
                setCollegeId("");
              }}
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="">Not specified</option>
              {filteredCities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="event-college" className={labelClass}>
              College / institution
            </label>
            <select
              id="event-college"
              value={collegeId}
              onChange={(event) => setCollegeId(event.target.value)}
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="">Not specified</option>
              {filteredColleges.map((college) => (
                <option key={college.id} value={college.id}>
                  {college.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="event-venue" className={labelClass}>
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              maxLength={200}
              value={venue}
              onChange={(event) => setVenue(event.target.value)}
              className={inputClass}
            />
          </div>
          {campaigns.length > 0 ? (
            <div>
              <label htmlFor="event-campaign" className={labelClass}>
                Campaign
              </label>
              <select
                id="event-campaign"
                value={campaignId}
                onChange={(event) => setCampaignId(event.target.value)}
                className={`mt-1 w-full ${selectClass}`}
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
          {mode === "devrel" && ambassadors.length > 0 ? (
            <div>
              <label htmlFor="event-ambassador" className={labelClass}>
                Primary ambassador organiser (optional)
              </label>
              <select
                id="event-ambassador"
                value={primaryAmbassadorId}
                onChange={(event) =>
                  setPrimaryAmbassadorId(event.target.value)
                }
                className={`mt-1 w-full ${selectClass}`}
              >
                <option value="">DevRel team member (you)</option>
                {ambassadors.map((ambassador) => (
                  <option key={ambassador.id} value={ambassador.id}>
                    {ambassador.displayName} ({ambassador.status})
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label htmlFor="event-registration-url" className={labelClass}>
              Registration URL (optional)
            </label>
            <input
              id="event-registration-url"
              type="url"
              maxLength={500}
              value={registrationUrl}
              onChange={(event) => setRegistrationUrl(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="event-capacity" className={labelClass}>
              Capacity (optional)
            </label>
            <input
              id="event-capacity"
              type="number"
              min={0}
              max={100000}
              value={capacity}
              onChange={(event) => setCapacity(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="event-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="event-description"
              rows={2}
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="event-objectives" className={labelClass}>
              Objectives
            </label>
            <textarea
              id="event-objectives"
              rows={2}
              maxLength={2000}
              value={objectives}
              onChange={(event) => setObjectives(event.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        {mode === "devrel" ? (
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={asDraft}
              onChange={(event) => setAsDraft(event.target.checked)}
            />
            Save as draft instead of approving immediately
          </label>
        ) : null}
        {error ? (
          <p
            id="event-error"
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
          {pending ? "Creating event..." : "Create event"}
        </button>
      </form>
    </details>
  );
}
