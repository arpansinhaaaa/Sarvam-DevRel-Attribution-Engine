import Link from "next/link";
import { notFound } from "next/navigation";
import {
  EmptyState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
} from "@/components/ui";
import { getAmbassadorPerformance } from "@/db/services/hub";
import {
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
} from "@/lib/format";
import { factorLabel, SCORE_FACTOR_KEYS } from "@/lib/scoring";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function AmbassadorDetailPage({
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
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">Ambassador</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
    );
  }

  const performance = await getAmbassadorPerformance({
    organisationId: membership.organisationId,
    ambassadorId: id,
  });
  if (!performance) {
    notFound();
  }

  const { ambassador, score, events, statusHistory, telemetryConnected } =
    performance;

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title={ambassador.displayName}
        description={`${membership.organisationName} · ${[ambassador.cityName, ambassador.stateName].filter(Boolean).join(", ") || "Location not provided"} · Joined ${formatDate(ambassador.joinDate)}`}
        actions={
          <>
            <StatusBadge status={ambassador.status} />
            <Link
              href="/app/leaderboards"
              className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
            >
              Back to leaderboards
            </Link>
          </>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard
          label="Potential score"
          value={score.score.toFixed(1)}
          hint={`${score.evidenceCoverage}% evidence coverage`}
        />
        <StatCard
          label="Approved events"
          value={formatNumber(ambassador.approvedEvents)}
          hint={`${ambassador.events} total`}
        />
        <StatCard
          label="Unique registrations"
          value={formatNumber(ambassador.uniqueRegistrations)}
        />
        <StatCard
          label="Attendance conversion"
          value={formatPercent(ambassador.attendanceConversion)}
          hint={`${formatNumber(ambassador.attendance)} attended`}
        />
        <StatCard
          label="Verified API activations"
          value={
            telemetryConnected
              ? formatNumber(ambassador.verifiedApiActivations)
              : "Not connected"
          }
        />
      </section>

      <SectionCard
        title="Potential score breakdown"
        description={score.explanation}
        actions={
          <ProvenanceBadge
            label={score.rising ? "Rising" : "Decision support"}
            tone={score.rising ? "green" : "neutral"}
          />
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                <th className="py-2 pr-4 font-medium">Factor</th>
                <th className="py-2 pr-4 text-right font-medium">Score</th>
                <th className="py-2 pr-4 text-right font-medium">Weight</th>
                <th className="py-2 pr-4 font-medium">Source</th>
                <th className="py-2 font-medium">Explanation</th>
              </tr>
            </thead>
            <tbody>
              {SCORE_FACTOR_KEYS.map((key) => {
                const factor = score.factors[key];
                if (!factor) return null;
                return (
                  <tr key={key} className="border-b border-neutral-100 align-top">
                    <td className="py-2 pr-4 font-medium text-neutral-900">
                      {factorLabel(key)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-900">
                      {factor.insufficientData
                        ? "Insufficient data"
                        : factor.score.toFixed(1)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-600">
                      {factor.weight}%
                    </td>
                    <td className="py-2 pr-4 text-neutral-600">
                      {factor.sourceMetric}
                    </td>
                    <td className="py-2 text-neutral-600">
                      {factor.explanation}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-neutral-500">
          This is a programme decision-support score, not an objective measure
          of a person&apos;s worth or ability.
        </p>
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Events"
          description="Events where this ambassador is the primary organiser."
        >
          {events.length === 0 ? (
            <EmptyState
              title="No events yet"
              description="Events organised by this ambassador will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                    <th className="py-2 pr-4 font-medium">Event</th>
                    <th className="py-2 pr-4 font-medium">Type</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => (
                    <tr key={event.id} className="border-b border-neutral-100">
                      <td className="py-2 pr-4 font-medium text-neutral-900">
                        <Link
                          href={`/app/events/${event.id}`}
                          className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                        >
                          {event.name}
                        </Link>
                      </td>
                      <td className="py-2 pr-4 text-neutral-600">
                        {event.eventType.replaceAll("_", " ")}
                      </td>
                      <td className="py-2 pr-4">
                        <StatusBadge status={event.status} />
                      </td>
                      <td className="py-2 text-neutral-600">
                        {formatDate(event.startsAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Status history"
          description="Every status change is manual, evidence-based and audit-logged."
        >
          {statusHistory.length === 0 ? (
            <EmptyState
              title="No status changes"
              description="Status changes appear here with their reason."
            />
          ) : (
            <ul className="divide-y divide-neutral-100 text-sm">
              {statusHistory.map((row) => (
                <li key={row.id} className="py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-neutral-900">
                      {row.fromStatus ?? "new"} → {row.toStatus}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {formatDateTime(row.createdAt)}
                    </span>
                  </div>
                  {row.reason ? (
                    <p className="mt-0.5 text-xs text-neutral-600">
                      {row.reason}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
