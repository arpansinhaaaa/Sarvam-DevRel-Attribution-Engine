import Link from "next/link";
import { notFound } from "next/navigation";
import EventReportForm from "@/components/event-report-form";
import EventWorkflowActions from "@/components/event-workflow-actions";
import ParticipantRecordForm from "@/components/participant-record-form";
import {
  Alert,
  EmptyState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import {
  EventNotFoundError,
  getEventDetail,
} from "@/db/services/events";
import { eventTypeLabel } from "@/lib/events";
import {
  formatDateTime,
  formatPercent,
} from "@/lib/format";
import { ambassadorWorkspaceAccess } from "@/lib/rbac";
import { getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function AmbassadorEventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const context = await getWorkspaceContextCached();
  if (!context || !context.ambassador) return null;
  const ambassador = context.ambassador;

  if (!ambassadorWorkspaceAccess(ambassador.status)) {
    return (
      <Alert tone="warning">
        <h1 className="text-lg font-semibold">
          Your ambassador access is currently {ambassador.status}
        </h1>
        <p className="mt-2 text-sm">
          Contact your programme manager if you believe this is unexpected.
        </p>
      </Alert>
    );
  }

  let event;
  try {
    event = await getEventDetail({
      organisationId: ambassador.organisationId,
      eventId: id,
      ambassadorId: ambassador.id,
    });
  } catch (error) {
    if (error instanceof EventNotFoundError) {
      notFound();
    }
    throw error;
  }

  const eventParticipants = new Map<
    string,
    { id: string; displayName: string | null; emailProtected: string | null }
  >();
  for (const row of [...event.registrationRows, ...event.attendanceRows]) {
    if (!eventParticipants.has(row.participantId)) {
      eventParticipants.set(row.participantId, {
        id: row.participantId,
        displayName: row.participantName,
        emailProtected: null,
      });
    }
  }
  const participants = Array.from(eventParticipants.values());
  const report = event.report;
  const canSubmitReport =
    (event.status === "approved" || event.status === "completed") &&
    (!report ||
      report.status === "changes_requested" ||
      report.status === "rejected");
  const conversion =
    event.counts.uniqueRegistrations > 0
      ? event.counts.attendance / event.counts.uniqueRegistrations
      : null;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/ambassador/events"
          className="text-sm text-neutral-600 underline decoration-neutral-300 underline-offset-2 hover:text-neutral-900"
        >
          Back to your events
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
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Starts
            </dt>
            <dd className="mt-1 text-neutral-900">
              {formatDateTime(event.startsAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Ends
            </dt>
            <dd className="mt-1 text-neutral-900">
              {formatDateTime(event.endsAt)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              Location
            </dt>
            <dd className="mt-1 text-neutral-900">
              {[event.venue, event.cityName, event.stateName]
                .filter(Boolean)
                .join(", ") || "Not specified"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">
              College / institution
            </dt>
            <dd className="mt-1 text-neutral-900">
              {event.collegeName ?? "Not specified"}
            </dd>
          </div>
        </dl>
        {event.description ? (
          <p className="mt-4 whitespace-pre-wrap text-sm text-neutral-700">
            {event.description}
          </p>
        ) : null}
      </SectionCard>

      <SectionCard
        title="Workflow"
        description="Submit your draft for DevRel review. Every status change is recorded with a reason."
      >
        <EventWorkflowActions
          eventId={event.id}
          organisationId={ambassador.organisationId}
          status={event.status}
          mode="ambassador"
        />
      </SectionCard>

      <SectionCard
        title="Registrations and attendance"
        description="Record registrations and actual check-ins for your event. Duplicates are ignored."
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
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
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="rounded-lg border border-neutral-200 p-4">
            <h3 className="text-sm font-semibold text-neutral-900">
              Record registration
            </h3>
            <div className="mt-3">
              <ParticipantRecordForm
                eventId={event.id}
                organisationId={ambassador.organisationId}
                kind="registration"
                participants={participants}
              />
            </div>
          </div>
          <div className="rounded-lg border border-neutral-200 p-4">
            <h3 className="text-sm font-semibold text-neutral-900">
              Record attendance
            </h3>
            <div className="mt-3">
              <ParticipantRecordForm
                eventId={event.id}
                organisationId={ambassador.organisationId}
                kind="attendance"
                participants={participants}
              />
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Event report"
        description="Submit actual attendance, outcomes and supporting evidence after the event. A DevRel manager reviews and approves the report."
      >
        {report ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={report.status} />
              {report.reviewedAt ? (
                <span className="text-xs text-neutral-500">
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
            {report.agentReview ? (
              <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-neutral-900">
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
                <p className="mt-2 text-sm text-neutral-700">
                  {report.agentReview.summary}
                </p>
                <p className="mt-2 text-xs text-neutral-500">
                  Draft recommendation only. A DevRel manager makes the final
                  decision.
                </p>
              </div>
            ) : null}
          </div>
        ) : (
          <EmptyState
            title="No event report yet"
            description="Once the event is approved and has taken place, submit the report here."
          />
        )}

        {canSubmitReport ? (
          <div className="mt-6 border-t border-neutral-200 pt-5">
            <h3 className="text-sm font-semibold text-neutral-900">
              {report ? "Resubmit event report" : "Submit event report"}
            </h3>
            <div className="mt-3">
              <EventReportForm
                eventId={event.id}
                organisationId={ambassador.organisationId}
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
