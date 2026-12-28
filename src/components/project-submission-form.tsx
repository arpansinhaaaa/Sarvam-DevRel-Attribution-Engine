"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { selectClass } from "@/components/ui";

export default function ProjectSubmissionForm({
  organisationId,
  participants,
  campaigns,
  events,
}: {
  organisationId: string;
  participants: Array<{
    id: string;
    displayName: string | null;
  }>;
  campaigns: Array<{ id: string; name: string }>;
  events: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [participantId, setParticipantId] = useState("");
  const [campaignId, setCampaignId] = useState("");
  const [eventId, setEventId] = useState("");
  const [repositoryUrl, setRepositoryUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [description, setDescription] = useState("");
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
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          participantId,
          ...(campaignId ? { campaignId } : {}),
          ...(eventId ? { eventId } : {}),
          ...(repositoryUrl.trim() ? { repositoryUrl: repositoryUrl.trim() } : {}),
          ...(demoUrl.trim() ? { demoUrl: demoUrl.trim() } : {}),
          ...(description.trim() ? { description: description.trim() } : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not record the project submission.");
        submittingRef.current = false;
        setPending(false);
        return;
      }
      const body = (await response.json()) as { id: string };
      setMessage("Project submitted. It is now waiting for human review.");
      setParticipantId("");
      setCampaignId("");
      setEventId("");
      setRepositoryUrl("");
      setDemoUrl("");
      setDescription("");
      router.push(`/app/projects/${body.id}`);
      router.refresh();
    } catch {
      setError(
        "Could not record the project submission. Check your connection and try again.",
      );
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
        Submit a project
      </summary>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="project-participant" className={labelClass}>
              Developer
            </label>
            <select
              id="project-participant"
              required
              value={participantId}
              onChange={(event) => setParticipantId(event.target.value)}
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="">Select a developer</option>
              {participants.map((participant) => (
                <option key={participant.id} value={participant.id}>
                  {participant.displayName ?? "Unnamed developer"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="project-campaign" className={labelClass}>
              Campaign (optional)
            </label>
            <select
              id="project-campaign"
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
          <div>
            <label htmlFor="project-event" className={labelClass}>
              Event (optional)
            </label>
            <select
              id="project-event"
              value={eventId}
              onChange={(event) => setEventId(event.target.value)}
              className={`mt-1 w-full ${selectClass}`}
            >
              <option value="">No event</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="project-repository" className={labelClass}>
              Repository URL
            </label>
            <input
              id="project-repository"
              type="url"
              maxLength={500}
              placeholder="https://github.com/org/repo"
              value={repositoryUrl}
              onChange={(event) => setRepositoryUrl(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="project-demo" className={labelClass}>
              Live demo URL
            </label>
            <input
              id="project-demo"
              type="url"
              maxLength={500}
              placeholder="https://demo.example.com"
              value={demoUrl}
              onChange={(event) => setDemoUrl(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="project-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="project-description"
              rows={3}
              maxLength={2000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={inputClass}
            />
          </div>
        </div>
        <p className="text-xs text-muted">
          Add a repository URL or a live demo URL as evidence. A submission is
          not a verified project until a human reviewer approves it.
        </p>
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
          {pending ? "Submitting..." : "Submit project"}
        </button>
      </form>
    </details>
  );
}
