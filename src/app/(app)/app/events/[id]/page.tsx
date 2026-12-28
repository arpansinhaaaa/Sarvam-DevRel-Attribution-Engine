import Link from "next/link";
import { notFound } from "next/navigation";
import EventReportForm from "@/components/event-report-form";
import EventReportReviewActions from "@/components/event-report-review-actions";
import EventWorkflowActions from "@/components/event-workflow-actions";
import ParticipantRecordForm from "@/components/participant-record-form";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import {
  EventNotFoundError,
  getEventDetail,
  listParticipants,
} from "@/db/services/events";
import type { EventEvidence } from "@/db/schema/events";
import { eventTypeLabel } from "@/lib/events";
import { formatDateTime, formatPercent } from "@/lib/format";
import { canApproveEvents, canManageProgramme } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

function evidenceLinks(evidence: EventEvidence | null) {
  if (!evidence) return [];
  const links: Array<{ label: string; url: string }> = [];
  if (evidence.agendaUrl) links.push({ label: "Agenda", url: evidence.agendaUrl });
  if (evidence.attendanceExportUrl) {
    links.push({
      label: "Attendance export",
      url: evidence.attendanceExportUrl,
    });
  }
  if (evidence.recordingUrl) {
    links.push({ label: "Recording", url: evidence.recordingUrl });
  }
  if (evidence.eventPageUrl) {
    links.push({ label: "Event page", url: evidence.eventPageUrl });
  }
  if (evidence.slidesUrl) {
    links.push({ label: "Slides", url: evidence.slidesUrl });
  }
  if (evidence.reportUrl) {
    links.push({ label: "Report", url: evidence.reportUrl });
  }
  (evidence.photosUrls ?? []).forEach((url, index) => {
    links.push({ label: `Photo ${index + 1}`, url });
  });
  (evidence.projectLinks ?? []).forEach((url, index) => {
    links.push({ label: `Project ${index + 1}`, url });
  });
  return links;
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Event" />
    );
  }

  let event;
  try {
    event = await getEventDetail({
      organisationId: membership.organisationId,
      eventId: id,
    });
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      notFound();
    }
    throw error;
  }

  const participants = await listParticipants(membership.organisationId);
  const canManage = canManageProgramme(membership.role);
  const canApprove = canApproveEvents(membership.role);
  const report = event.report;
  const canSubmitReport =
    canManage &&
    (event.status === "approved" || event.status === "completed") &&
    (!report ||
      report.status === "changes_requested" ||
      report.status === "rejected");
  const conversion =
    event.counts.uniqueRegistrations > 0
      ? event.counts.attendance / event.counts.uniqueRegistrations
      : null;
  const links = evidenceLinks(report?.evidence ?? null);

  return (
    <div className="max-w-5xl space-y-8">
      <div>
        <Link
          href="/app/events"
          className="text-sm text-muted underline decoration-line underline-offset-2 hover:text-ink"
        >
          Back to events
        </Link>
      </div>

      <PageHeader
        title={event.name}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{eventTypeLabel(event.eventType)}</span>
            <span>·</span>
            <span>{event.format}</span>
            <StatusBadge status={event.status} />
          </span>
        }
      />

      <SectionCard title="Event overview">
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Starts
            </dt>
            <dd className="mt-1 text-ink">
              {formatDateTime(event.startsAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Ends
            </dt>
            <dd className="mt-1 text-ink">
              {formatDateTime(event.endsAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Location
            </dt>
            <dd className="mt-1 text-ink">
              {[event.venue, event.cityName, event.stateName]
                .filter(Boolean)
                .join(", ") || "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              College / institution
            </dt>
            <dd className="mt-1 text-ink">
              {event.collegeName ?? "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Campaign
            </dt>
            <dd className="mt-1 text-ink">
              {event.campaignName ?? "No campaign"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Capacity
            </dt>
            <dd className="mt-1 text-ink">
              {event.capacity ?? "Not set"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Organisers
            </dt>
            <dd className="mt-1 text-ink">
              {event.organisers.length === 0
                ? "Not recorded"
                : event.organisers
                    .map(
                      (organiser) =>
                        `${organiser.name ?? "Unknown"} (${organiser.role.replaceAll("_", " ")})`,
                    )
                    .join(", ")}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-muted">
              Registration URL
            </dt>
            <dd className="mt-1 break-all text-ink">
              {event.registrationUrl ? (
                <a
                  href={event.registrationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-line underline-offset-2 hover:decoration-ink"
                >
                  {event.registrationUrl}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                "Not set"
              )}
            </dd>
          </div>
        </dl>
        {event.description ? (
          <div className="mt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Description
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-ink">
              {event.description}
            </p>
          </div>
        ) : null}
        {event.objectives ? (
          <div className="mt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Objectives
            </p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-ink">
              {event.objectives}
            </p>
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        title="Workflow"
        description="Every status change is recorded in the audit log with a reason."
      >
        <EventWorkflowActions
          eventId={event.id}
          organisationId={membership.organisationId}
          status={event.status}
          mode="devrel"
        />
      </SectionCard>

      <SectionCard
        title="Registrations and attendance"
        description="Registrations and actual check-ins are tracked separately and deduplicated per participant."
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard
            label="Registrations"
            value={event.counts.registrations}
          />
          <StatCard
            label="Unique registrations"
            value={event.counts.uniqueRegistrations}
          />
          <StatCard label="Attendance" value={event.counts.attendance} />
          <StatCard
            label="Attendance conversion"
            value={formatPercent(conversion)}
            hint={`${event.counts.attendance} attended / ${event.counts.uniqueRegistrations} registered`}
          />
          <StatCard
            label="Verified API activations"
            value={event.counts.verifiedApiActivations}
            hint="Verified integration events only"
          />
          <StatCard
            label="Projects"
            value={`${event.counts.verifiedProjects} / ${event.counts.projectSubmissions}`}
            hint="Verified / submitted"
          />
        </div>

        {canManage ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2">
            <div className="rounded-lg border border-line p-4">
              <h3 className="text-sm font-semibold text-ink">
                Record registration
              </h3>
              <div className="mt-3">
                <ParticipantRecordForm
                  eventId={event.id}
                  organisationId={membership.organisationId}
                  kind="registration"
                  participants={participants}
                />
              </div>
            </div>
            <div className="rounded-lg border border-line p-4">
              <h3 className="text-sm font-semibold text-ink">
                Record attendance
              </h3>
              <div className="mt-3">
                <ParticipantRecordForm
                  eventId={event.id}
                  organisationId={membership.organisationId}
                  kind="attendance"
                  participants={participants}
                />
              </div>
            </div>
          </div>
        ) : null}

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Registrations
            </h3>
            {event.registrationRows.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                No registrations recorded yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-line text-sm">
                {event.registrationRows.map((row) => (
                  <li
                    key={row.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span className="text-ink">
                      {row.participantName ?? "Unnamed participant"}
                    </span>
                    <span className="text-xs text-muted">
                      {formatDateTime(row.registeredAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Attendance
            </h3>
            {event.attendanceRows.length === 0 ? (
              <p className="mt-2 text-sm text-muted">
                No check-ins recorded yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-line text-sm">
                {event.attendanceRows.map((row) => (
                  <li
                    key={row.id}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <span className="text-ink">
                      {row.participantName ?? "Unnamed participant"}
                    </span>
                    <span className="text-xs text-muted">
                      {formatDateTime(row.checkedInAt)}
                      {row.method ? ` · ${row.method}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Event report"
        description="Only approved reports feed official dashboards and leaderboards. The review agent drafts a recommendation; a manager decides."
      >
        {report ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={report.status} />
              {report.reviewedAt ? (
                <span className="text-xs text-muted">
                  Reviewed {formatDateTime(report.reviewedAt)}
                </span>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <StatCard
                label="Attendance claimed"
                value={report.attendanceCount}
              />
              <StatCard
                label="New developers"
                value={report.newDevelopersCount}
              />
              <StatCard
                label="Activations claimed"
                value={report.activatedDevelopersCount}
                hint="Not verified telemetry"
              />
              <StatCard
                label="Projects submitted"
                value={report.projectSubmissionsCount}
              />
              <StatCard
                label="Projects verified"
                value={report.verifiedProjectsCount}
              />
            </div>

            {report.reportText ? (
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Report
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink">
                  {report.reportText}
                </p>
              </div>
            ) : null}
            {report.lessonsLearned ? (
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Lessons learned
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-ink">
                  {report.lessonsLearned}
                </p>
              </div>
            ) : null}

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                Supporting evidence
              </p>
              {links.length === 0 ? (
                <p className="mt-1 text-sm text-muted">
                  No evidence links supplied.
                </p>
              ) : (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {links.map((link) => (
                    <li key={`${link.label}-${link.url}`}>
                      <a
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-11 items-center rounded border border-line px-2 py-1 text-xs text-ink hover:bg-surface-subtle"
                      >
                        {link.label}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {report.agentReview ? (
              <div className="rounded-lg border border-line bg-surface-subtle p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-ink">
                    Review agent draft:{" "}
                    {report.agentReview.recommendation.replaceAll("_", " ")}
                  </p>
                  <ProvenanceBadge
                    label={
                      report.agentReview.liveModelCall
                        ? "Live model call"
                        : "Deterministic fallback"
                    }
                    tone={
                      report.agentReview.liveModelCall ? "blue" : "neutral"
                    }
                  />
                </div>
                <p className="mt-1 text-xs text-muted">
                  Confidence{" "}
                  {Math.round(report.agentReview.confidence * 100)}% · model{" "}
                  {report.agentReview.modelId}
                  {report.agentReview.prismModelId
                    ? ` · flags by ${report.agentReview.prismModelId}`
                    : ""}{" "}
                  · rubric {report.agentReview.rubricVersion}
                </p>
                <p className="mt-2 text-sm text-ink">
                  {report.agentReview.summary}
                </p>
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">
                      Rubric
                    </p>
                    <ul className="mt-1 space-y-1 text-xs text-ink">
                      {report.agentReview.rubric.map((item) => (
                        <li key={item.key}>
                          {item.present ? "Present" : "Missing"} · {item.label}{" "}
                          ({item.weight}%)
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">
                      Cross-checks
                    </p>
                    <ul className="mt-1 space-y-1 text-xs text-ink">
                      {report.agentReview.crossChecks.map((check) => (
                        <li key={check.key}>
                          {check.consistent ? "Consistent" : "Flagged"} ·{" "}
                          {check.label}: claimed {check.claimed}, tracked{" "}
                          {check.tracked ?? "n/a"}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                {report.agentReview.flags &&
                report.agentReview.flags.length > 0 ? (
                  <div className="mt-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">
                      Needs-attention flags
                    </p>
                    <ul className="mt-1 space-y-1 text-xs text-ink">
                      {report.agentReview.flags.map((flag) => (
                        <li key={flag.question}>
                          {flag.question}{" "}
                          <span className="font-medium">{flag.answer}</span> (
                          {Math.round(flag.probability * 100)}%)
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <p className="mt-3 text-xs text-muted">
                  Draft recommendation only. A DevRel manager makes the final
                  decision.
                </p>
              </div>
            ) : null}

            {canApprove && report.status === "submitted" ? (
              <div className="rounded-lg border border-line p-4">
                <h3 className="text-sm font-semibold text-ink">
                  Review this report
                </h3>
                <div className="mt-3">
                  <EventReportReviewActions
                    eventId={event.id}
                    organisationId={membership.organisationId}
                  />
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <EmptyState
            title="No event report yet"
            description="After the event takes place, submit actual attendance, outcomes and supporting evidence."
          />
        )}

        {canSubmitReport ? (
          <div className="mt-6 border-t border-line pt-5">
            <h3 className="text-sm font-semibold text-ink">
              {report ? "Resubmit event report" : "Submit event report"}
            </h3>
            <div className="mt-3">
              <EventReportForm
                eventId={event.id}
                organisationId={membership.organisationId}
                existingReport={
                  report
                    ? {
                        attendanceCount: report.attendanceCount,
                        newDevelopersCount: report.newDevelopersCount,
                        activatedDevelopersCount:
                          report.activatedDevelopersCount,
                        projectSubmissionsCount:
                          report.projectSubmissionsCount,
                        verifiedProjectsCount: report.verifiedProjectsCount,
                        reportText: report.reportText,
                        lessonsLearned: report.lessonsLearned,
                        evidence: report.evidence,
                      }
                    : null
                }
              />
            </div>
          </div>
        ) : null}
      </SectionCard>
    </div>
  );
}
