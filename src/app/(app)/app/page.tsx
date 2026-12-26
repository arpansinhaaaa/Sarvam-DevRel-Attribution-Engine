import Link from "next/link";
import CreateOrganisationForm from "@/components/create-organisation-form";
import HubFilterForm from "@/components/hub-filter-form";
import MonthlyTrendChart from "@/components/monthly-trend-chart";
import {
  Alert,
  EmptyState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
  buttonPrimary,
  buttonSecondary,
} from "@/components/ui";
import {
  getHubOverview,
  listAmbassadorStatusHistoryForOrg,
} from "@/db/services/hub";
import {
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import { listIntegrations } from "@/db/services/integrations";
import {
  countEventsByVerification,
  countProductEvents,
  listRecentEvents,
} from "@/db/services/telemetry";
import {
  formatDateTime,
  formatNumber,
  formatPercent,
} from "@/lib/format";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import {
  resolveHubFilters,
  searchParamsToRecord,
} from "@/lib/server/hub-filters";

export const dynamic = "force-dynamic";

export default async function AppOverviewPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);

  if (!membership) {
    return (
      <div className="mx-auto max-w-xl">
        <PageHeader
          title="Welcome"
          description="Your account is ready. Create an organisation to start measuring your developer programmes."
        />
        <div className="mt-6">
          <CreateOrganisationForm />
        </div>
      </div>
    );
  }

  const params = await searchParams;
  const { dateRange, filters } = resolveHubFilters({
    organisationId: membership.organisationId,
    params: searchParamsToRecord(params),
    defaultPreset: "last_90",
  });

  const [
    overview,
    recentEvents,
    integrations,
    statusHistory,
    verificationCounts,
    productEvents,
    states,
    cities,
    colleges,
    campaigns,
  ] = await Promise.all([
    getHubOverview(filters),
    listRecentEvents({
      organisationId: membership.organisationId,
      limit: 10,
    }),
    listIntegrations(membership.organisationId),
    listAmbassadorStatusHistoryForOrg(membership.organisationId, 8),
    countEventsByVerification(membership.organisationId),
    countProductEvents({
      organisationId: membership.organisationId,
      from: filters.from,
      to: filters.to,
      campaignId: filters.campaignId,
    }),
    listStates(),
    listCities(),
    listColleges(),
    listCampaignOptions(membership.organisationId),
  ]);

  const totals = overview.metrics.totals;
  const telemetryConnected = overview.metrics.telemetryConnected;
  const simulatedCount = verificationCounts.simulated ?? 0;

  const funnel = [
    {
      label: "Registered",
      value: totals.uniqueRegistrations,
      available: true,
    },
    { label: "Attended", value: totals.attendance, available: true },
    {
      label: "Verified API activation",
      value: totals.verifiedApiActivations,
      available: telemetryConnected,
    },
    {
      label: "Project submitted",
      value: totals.projectSubmissions,
      available: true,
    },
    {
      label: "Verified project",
      value: totals.verifiedProjects,
      available: true,
    },
  ];
  const maxFunnel = Math.max(
    1,
    ...funnel.filter((stage) => stage.available).map((stage) => stage.value),
  );

  const topStates = overview.metrics.geography.states
    .filter((state) => state.stateId !== null)
    .sort(
      (a, b) =>
        b.ambassadors - a.ambassadors || b.events - a.events,
    )
    .slice(0, 5);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Overview"
        description={`${membership.organisationName} · ${dateRange.label}. Every metric is calculated from stored records; missing telemetry is shown as not connected, never zero.`}
        actions={
          <>
            <Link href="/app/campaigns" className={buttonPrimary}>
              Create campaign
            </Link>
            <Link href="/app/integrations" className={buttonSecondary}>
              Connect integration
            </Link>
            <Link href="/app/analytics" className={buttonSecondary}>
              View analytics
            </Link>
          </>
        }
      />

      {simulatedCount > 0 ? (
        <Alert tone="warning">
          This workspace includes {simulatedCount} simulated demo event
          {simulatedCount === 1 ? "" : "s"}. Simulated data is labelled
          everywhere and excluded from production reports.
        </Alert>
      ) : null}

      <HubFilterForm
        action="/app"
        dateRange={dateRange}
        states={states}
        cities={cities}
        colleges={colleges}
        campaigns={campaigns}
        selected={{
          stateId: filters.stateId,
          cityId: filters.cityId,
          collegeId: filters.collegeId,
          eventType: filters.eventType,
          campaignId: filters.campaignId,
          status: filters.status,
        }}
        showStatus
      />

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Ambassador programme
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard label="Total ambassadors" value={totals.totalAmbassadors} />
          <StatCard
            label="Active"
            value={totals.activeAmbassadors}
            hint="Account status, not recent activity"
          />
          <StatCard label="Inactive" value={totals.inactiveAmbassadors} />
          <StatCard
            label="Newly onboarded"
            value={totals.newlyOnboarded}
            hint={dateRange.label}
          />
          <StatCard
            label="Pending / invited"
            value={totals.pendingAmbassadors}
          />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Developer outcomes
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <StatCard
            label="Developers acquired"
            value={totals.developersAcquired}
            hint="Unique registered participants"
          />
          <StatCard
            label="Verified API activations"
            value={
              telemetryConnected ? totals.verifiedApiActivations : "Not connected"
            }
            hint={
              telemetryConnected
                ? "Verified integration events only"
                : "Connect an integration to observe activations"
            }
          />
          <StatCard
            label="Project submissions"
            value={totals.projectSubmissions}
          />
          <StatCard
            label="Verified projects"
            value={totals.verifiedProjects}
            hint="Human-reviewed"
          />
          <StatCard
            label="Attendance conversion"
            value={formatPercent(totals.attendanceConversion)}
            hint={`${totals.attendance} attended / ${totals.uniqueRegistrations} unique registrations`}
          />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Product usage
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard
            label="API keys created"
            value={
              productEvents.connected
                ? formatNumber(productEvents.apiKeysCreated)
                : "Not connected"
            }
            hint={
              productEvents.connected
                ? "Verified integration events only"
                : "Connect an integration to observe product events"
            }
          />
          <StatCard
            label="API calls succeeded"
            value={
              productEvents.connected
                ? formatNumber(productEvents.apiCallsSucceeded)
                : "Not connected"
            }
            hint={
              productEvents.connected
                ? "First and subsequent successful calls"
                : "Connect an integration to observe API calls"
            }
          />
          <StatCard
            label="API calls failed"
            value={
              productEvents.connected
                ? formatNumber(productEvents.apiCallsFailed)
                : "Not connected"
            }
            hint={
              productEvents.connected
                ? "Verified integration events only"
                : "Connect an integration to observe API calls"
            }
          />
        </div>
      </section>

      <SectionCard
        title="Developer outcome funnel"
        description="Registrations and attendance are tracked separately. A registration, API key or click is never counted as a successful API call."
      >
        <div className="space-y-3">
          {funnel.map((stage) => (
            <div key={stage.label}>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-neutral-800">
                  {stage.label}
                </span>
                <span className="tabular-nums text-neutral-600">
                  {stage.available ? formatNumber(stage.value) : "Not connected"}
                </span>
              </div>
              <div className="mt-1 h-2 w-full rounded bg-neutral-100">
                {stage.available ? (
                  <div
                    className="h-2 rounded bg-neutral-900"
                    style={{
                      width: `${Math.round((stage.value / maxFunnel) * 100)}%`,
                    }}
                  />
                ) : null}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <ProvenanceBadge
            label="Verified activations require a verified integration"
            tone="green"
          />
          <ProvenanceBadge
            label="Missing telemetry is not shown as zero"
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Monthly performance"
        description={`Calendar months in Asia/Kolkata · ${dateRange.label}.`}
      >
        <MonthlyTrendChart data={overview.metrics.monthly} />
      </SectionCard>

      <SectionCard
        title="Top ambassadors by potential score"
        description="Transparent 0-100 decision-support score with configurable weights and insufficient-data handling."
        actions={
          <Link
            href="/app/leaderboards"
            className="text-sm font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
          >
            All leaderboards
          </Link>
        }
      >
        {overview.topAmbassadors.length === 0 ? (
          <EmptyState
            title="No ambassadors in this filter"
            description="Invite ambassadors or adjust the filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Ambassador</th>
                  <th className="py-2 pr-4 font-medium">Location</th>
                  <th className="py-2 pr-4 text-right font-medium">Score</th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Evidence coverage
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">Events</th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Registrations
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Attendance
                  </th>
                  <th className="py-2 text-right font-medium">
                    Verified activations
                  </th>
                </tr>
              </thead>
              <tbody>
                {overview.topAmbassadors.map((ambassador) => (
                  <tr
                    key={ambassador.ambassadorId}
                    className="border-b border-neutral-100 align-top"
                  >
                    <td className="py-2 pr-4 font-medium text-neutral-900">
                      <Link
                        href={`/app/ambassadors/${ambassador.ambassadorId}`}
                        className="underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                      >
                        {ambassador.displayName}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-neutral-600">
                      {[ambassador.cityName, ambassador.stateName]
                        .filter(Boolean)
                        .join(", ") || "Not provided"}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-900">
                      {ambassador.score}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-600">
                      {ambassador.evidenceCoverage}%
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {ambassador.events}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {ambassador.registrations}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {ambassador.attendance}
                    </td>
                    <td className="py-2 text-right tabular-nums text-neutral-700">
                      {telemetryConnected
                        ? ambassador.verifiedApiActivations
                        : "Not connected"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Geographic distribution"
          description="India only. Location comes from profiles and event records, never IP addresses."
          actions={
            <Link
              href="/app/geography"
              className="text-sm font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
            >
              Open geography explorer
            </Link>
          }
        >
          {topStates.length === 0 ? (
            <EmptyState
              title="No state data yet"
              description="Add ambassador locations or event locations to see the India distribution."
            />
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">State / UT</th>
                  <th className="py-2 pr-4 text-right font-medium">
                    Ambassadors
                  </th>
                  <th className="py-2 pr-4 text-right font-medium">Events</th>
                  <th className="py-2 text-right font-medium">Registrations</th>
                </tr>
              </thead>
              <tbody>
                {topStates.map((state) => (
                  <tr key={state.stateId} className="border-b border-neutral-100">
                    <td className="py-2 pr-4 text-neutral-900">
                      {state.stateName}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {state.ambassadors}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {state.events}
                    </td>
                    <td className="py-2 text-right tabular-nums text-neutral-700">
                      {state.registrations}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="mt-3 text-xs text-neutral-500">
            Location not provided: {overview.metrics.geography.unknown.ambassadors}{" "}
            ambassador(s), {overview.metrics.geography.unknown.events} event(s).
          </p>
        </SectionCard>

        <SectionCard
          title="Integration health"
          description="API adoption is only observed when a verified integration is connected."
          actions={
            <Link
              href="/app/integrations"
              className="text-sm font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
            >
              Manage integrations
            </Link>
          }
        >
          {integrations.length === 0 ? (
            <EmptyState
              title="No integrations connected"
              description="Connect a signed webhook, SDK or API usage connector to observe verified API adoption."
            />
          ) : (
            <ul className="divide-y divide-neutral-100 text-sm">
              {integrations.map((integration) => (
                <li
                  key={integration.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <div>
                    <Link
                      href={`/app/integrations/${integration.id}`}
                      className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                    >
                      {integration.name}
                    </Link>
                    <p className="text-xs text-neutral-500">
                      {integration.provider.replaceAll("_", " ")} ·{" "}
                      {integration.eventCount} events · last{" "}
                      {formatDateTime(integration.lastEventAt)}
                    </p>
                  </div>
                  <StatusBadge status={integration.status} />
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Recent developer activity"
          description="Latest canonical events with provenance preserved."
          actions={
            <Link
              href="/app/integrations"
              className="text-sm font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
            >
              View all
            </Link>
          }
        >
          {recentEvents.length === 0 ? (
            <EmptyState
              title="No events yet"
              description="Send a test event or run the simulator to see activity."
            />
          ) : (
            <ul className="divide-y divide-neutral-100 text-sm">
              {recentEvents.map((event) => (
                <li key={event.id} className="py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-neutral-900">
                      {event.eventName}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {formatDateTime(event.occurredAt)}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <ProvenanceBadge label={event.sourceType} />
                    <ProvenanceBadge
                      label={event.verificationStatus}
                      tone={
                        event.verificationStatus === "integration_verified"
                          ? "green"
                          : event.verificationStatus === "simulated"
                            ? "amber"
                            : "neutral"
                      }
                    />
                    {event.participantName ? (
                      <span className="text-xs text-neutral-600">
                        {event.participantName}
                      </span>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Recent ambassador status changes"
          description="Every status change is manual, evidence-based and audit-logged."
        >
          {statusHistory.length === 0 ? (
            <EmptyState
              title="No status changes yet"
              description="Status changes appear here with their reason."
            />
          ) : (
            <ul className="divide-y divide-neutral-100 text-sm">
              {statusHistory.map((row) => (
                <li key={row.id} className="py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-neutral-900">
                      {row.displayName ?? "Ambassador"}
                    </span>
                    <span className="text-xs text-neutral-500">
                      {formatDateTime(row.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    {row.fromStatus ?? "new"} → {row.toStatus}
                    {row.reason ? ` · ${row.reason}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <section className="flex flex-wrap gap-2">
        {[
          { label: "Ambassadors", href: "/app/ambassadors" },
          { label: "Events", href: "/app/events" },
          { label: "Event performance", href: "/app/events/performance" },
          { label: "Campaigns", href: "/app/campaigns" },
          { label: "Leaderboards", href: "/app/leaderboards" },
          { label: "India geography", href: "/app/geography" },
          { label: "Analytics", href: "/app/analytics" },
          { label: "Settings", href: "/app/settings" },
        ].map((item) => (
          <Link key={item.href} href={item.href} className={buttonSecondary}>
            {item.label}
          </Link>
        ))}
      </section>
    </div>
  );
}
