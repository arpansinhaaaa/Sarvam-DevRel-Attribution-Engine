"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import VoiceNoteButton from "@/components/voice-note-button";
import type {
  EventEvidence,
  EventReviewAgentResult,
} from "@/db/schema/events";

export type ExistingEventReport = {
  attendanceCount: number;
  newDevelopersCount: number;
  activatedDevelopersCount: number;
  projectSubmissionsCount: number;
  verifiedProjectsCount: number;
  reportText: string | null;
  lessonsLearned: string | null;
  evidence: EventEvidence | null;
};

function linesToArray(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export default function EventReportForm({
  eventId,
  organisationId,
  existingReport,
}: {
  eventId: string;
  organisationId: string;
  existingReport: ExistingEventReport | null;
}) {
  const router = useRouter();
  const [attendanceCount, setAttendanceCount] = useState(
    String(existingReport?.attendanceCount ?? 0),
  );
  const [newDevelopersCount, setNewDevelopersCount] = useState(
    String(existingReport?.newDevelopersCount ?? 0),
  );
  const [activatedDevelopersCount, setActivatedDevelopersCount] = useState(
    String(existingReport?.activatedDevelopersCount ?? 0),
  );
  const [projectSubmissionsCount, setProjectSubmissionsCount] = useState(
    String(existingReport?.projectSubmissionsCount ?? 0),
  );
  const [verifiedProjectsCount, setVerifiedProjectsCount] = useState(
    String(existingReport?.verifiedProjectsCount ?? 0),
  );
  const [reportText, setReportText] = useState(
    existingReport?.reportText ?? "",
  );
  const [lessonsLearned, setLessonsLearned] = useState(
    existingReport?.lessonsLearned ?? "",
  );
  const [agendaUrl, setAgendaUrl] = useState(
    existingReport?.evidence?.agendaUrl ?? "",
  );
  const [attendanceExportUrl, setAttendanceExportUrl] = useState(
    existingReport?.evidence?.attendanceExportUrl ?? "",
  );
  const [recordingUrl, setRecordingUrl] = useState(
    existingReport?.evidence?.recordingUrl ?? "",
  );
  const [eventPageUrl, setEventPageUrl] = useState(
    existingReport?.evidence?.eventPageUrl ?? "",
  );
  const [slidesUrl, setSlidesUrl] = useState(
    existingReport?.evidence?.slidesUrl ?? "",
  );
  const [reportUrl, setReportUrl] = useState(
    existingReport?.evidence?.reportUrl ?? "",
  );
  const [photosUrls, setPhotosUrls] = useState(
    (existingReport?.evidence?.photosUrls ?? []).join("\n"),
  );
  const [projectLinks, setProjectLinks] = useState(
    (existingReport?.evidence?.projectLinks ?? []).join("\n"),
  );
  const [result, setResult] = useState<EventReviewAgentResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setResult(null);

    const evidence: EventEvidence = {};
    if (agendaUrl.trim()) evidence.agendaUrl = agendaUrl.trim();
    if (attendanceExportUrl.trim()) {
      evidence.attendanceExportUrl = attendanceExportUrl.trim();
    }
    if (recordingUrl.trim()) evidence.recordingUrl = recordingUrl.trim();
    if (eventPageUrl.trim()) evidence.eventPageUrl = eventPageUrl.trim();
    if (slidesUrl.trim()) evidence.slidesUrl = slidesUrl.trim();
    if (reportUrl.trim()) evidence.reportUrl = reportUrl.trim();
    const photos = linesToArray(photosUrls);
    if (photos.length > 0) evidence.photosUrls = photos;
    const projects = linesToArray(projectLinks);
    if (projects.length > 0) evidence.projectLinks = projects;

    try {
      const response = await fetch(`/api/events/${eventId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          attendanceCount: Number.parseInt(attendanceCount || "0", 10),
          newDevelopersCount: Number.parseInt(newDevelopersCount || "0", 10),
          activatedDevelopersCount: Number.parseInt(
            activatedDevelopersCount || "0",
            10,
          ),
          projectSubmissionsCount: Number.parseInt(
            projectSubmissionsCount || "0",
            10,
          ),
          verifiedProjectsCount: Number.parseInt(
            verifiedProjectsCount || "0",
            10,
          ),
          ...(reportText.trim() ? { reportText: reportText.trim() } : {}),
          ...(lessonsLearned.trim()
            ? { lessonsLearned: lessonsLearned.trim() }
            : {}),
          ...(Object.keys(evidence).length > 0 ? { evidence } : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not submit the event report.");
        return;
      }
      const body = (await response.json()) as {
        agentReview: EventReviewAgentResult;
      };
      setResult(body.agentReview);
      router.refresh();
    } catch {
      setError(
        "Could not submit the event report. Check your connection and try again.",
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
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="report-attendance" className={labelClass}>
              Actual attendance
            </label>
            <input
              id="report-attendance"
              type="number"
              min={0}
              required
              value={attendanceCount}
              onChange={(event) => setAttendanceCount(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="report-new-devs" className={labelClass}>
              New developers acquired
            </label>
            <input
              id="report-new-devs"
              type="number"
              min={0}
              required
              value={newDevelopersCount}
              onChange={(event) => setNewDevelopersCount(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="report-activated" className={labelClass}>
              Activated developers (claimed)
            </label>
            <input
              id="report-activated"
              type="number"
              min={0}
              required
              value={activatedDevelopersCount}
              onChange={(event) =>
                setActivatedDevelopersCount(event.target.value)
              }
              className={inputClass}
            />
            <p className="mt-1 text-[11px] text-muted">
              Verified API activations are counted only from verified
              integration events, never from this claim.
            </p>
          </div>
          <div>
            <label htmlFor="report-projects" className={labelClass}>
              Project submissions
            </label>
            <input
              id="report-projects"
              type="number"
              min={0}
              required
              value={projectSubmissionsCount}
              onChange={(event) =>
                setProjectSubmissionsCount(event.target.value)
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="report-verified-projects" className={labelClass}>
              Verified projects
            </label>
            <input
              id="report-verified-projects"
              type="number"
              min={0}
              required
              value={verifiedProjectsCount}
              onChange={(event) =>
                setVerifiedProjectsCount(event.target.value)
              }
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="report-text" className={labelClass}>
              Post-event report
            </label>
            <textarea
              id="report-text"
              rows={3}
              maxLength={5000}
              value={reportText}
              onChange={(event) => setReportText(event.target.value)}
              className={inputClass}
            />
            <VoiceNoteButton
              organisationId={organisationId}
              onTranscript={(text) =>
                setReportText((current) =>
                  current.trim() ? `${current.trim()} ${text}` : text,
                )
              }
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="report-lessons" className={labelClass}>
              Lessons learned
            </label>
            <textarea
              id="report-lessons"
              rows={2}
              maxLength={5000}
              value={lessonsLearned}
              onChange={(event) => setLessonsLearned(event.target.value)}
              className={inputClass}
            />
            <VoiceNoteButton
              organisationId={organisationId}
              onTranscript={(text) =>
                setLessonsLearned((current) =>
                  current.trim() ? `${current.trim()} ${text}` : text,
                )
              }
            />
          </div>
        </div>

        <fieldset className="rounded-lg border border-border p-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Supporting evidence
          </legend>
          <p className="mb-3 text-xs text-muted">
            The review rubric checks agenda, attendance export, photos or
            recording, report text and project links. Only public links; never
            include secrets or private request data.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="evidence-agenda" className={labelClass}>
                Agenda URL
              </label>
              <input
                id="evidence-agenda"
                type="url"
                maxLength={500}
                value={agendaUrl}
                onChange={(event) => setAgendaUrl(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="evidence-attendance" className={labelClass}>
                Attendance export URL
              </label>
              <input
                id="evidence-attendance"
                type="url"
                maxLength={500}
                value={attendanceExportUrl}
                onChange={(event) => setAttendanceExportUrl(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="evidence-recording" className={labelClass}>
                Recording URL
              </label>
              <input
                id="evidence-recording"
                type="url"
                maxLength={500}
                value={recordingUrl}
                onChange={(event) => setRecordingUrl(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="evidence-event-page" className={labelClass}>
                Event page URL
              </label>
              <input
                id="evidence-event-page"
                type="url"
                maxLength={500}
                value={eventPageUrl}
                onChange={(event) => setEventPageUrl(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="evidence-slides" className={labelClass}>
                Slides URL
              </label>
              <input
                id="evidence-slides"
                type="url"
                maxLength={500}
                value={slidesUrl}
                onChange={(event) => setSlidesUrl(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="evidence-report" className={labelClass}>
                Report URL
              </label>
              <input
                id="evidence-report"
                type="url"
                maxLength={500}
                value={reportUrl}
                onChange={(event) => setReportUrl(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="evidence-photos" className={labelClass}>
                Photo URLs (one per line)
              </label>
              <textarea
                id="evidence-photos"
                rows={2}
                value={photosUrls}
                onChange={(event) => setPhotosUrls(event.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="evidence-projects" className={labelClass}>
                Project links (one per line)
              </label>
              <textarea
                id="evidence-projects"
                rows={2}
                value={projectLinks}
                onChange={(event) => setProjectLinks(event.target.value)}
                className={inputClass}
              />
            </div>
          </div>
        </fieldset>

        {error ? (
          <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-lg bg-brand px-3 py-2 text-sm font-medium text-on-brand disabled:opacity-60"
        >
          {pending ? "Submitting report..." : "Submit event report"}
        </button>
      </form>

      {result ? (
        <div className="rounded-lg border border-border bg-surface-subtle p-4">
          <p className="text-sm font-semibold text-ink">
            Review agent draft: {result.recommendation.replaceAll("_", " ")}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Confidence {Math.round(result.confidence * 100)}% · model{" "}
            {result.modelId}
            {result.usedFallback ? " (fallback)" : ""} ·{" "}
            {result.liveModelCall
              ? "live model call"
              : "deterministic fallback, no live model call"}
          </p>
          <p className="mt-2 text-sm text-ink-muted">{result.summary}</p>
          {result.flags && result.flags.length > 0 ? (
            <ul className="mt-2 space-y-1 text-xs text-ink-muted">
              {result.flags.map((flag) => (
                <li key={flag.question}>
                  {flag.question}{" "}
                  <span className="font-medium">{flag.answer}</span> (
                  {Math.round(flag.probability * 100)}%)
                </li>
              ))}
            </ul>
          ) : null}
          <p className="mt-2 text-xs text-muted">
            This is a draft recommendation only. A DevRel manager makes the
            final decision.
          </p>
        </div>
      ) : null}
    </div>
  );
}
