import { Suspense } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import CreateOrganisationForm from "@/components/create-organisation-form";
import DashboardFreshness from "@/components/dashboard-freshness";
import HubFilterForm from "@/components/hub-filter-form";
import { OverviewMetricsSkeleton } from "@/components/loading-skeletons";
import MonthlyTrendChart from "@/components/monthly-trend-chart-lazy";
import OnboardingChecklist from "@/components/onboarding-checklist";
import {
  Alert,
  EmptyState,
  Funnel,
  MetricCard,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
  StatusBadge,
  buttonPrimary,
  buttonSecondary,
} from "@/components/ui";
import { getActiveActivationDefinition } from "@/db/services/activation";
import {
  getHubOverview,
  getRetentionCohorts,
  listAmbassadorStatusHistoryForOrg,
  type HubFilters,
} from "@/db/services/hub";
import {
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import { listIntegrations } from "@/db/services/integrations";
import { getWorkspaceOnboardingState } from "@/db/services/onboarding";
import {
  countEventsByVerification,
  countProductEvents,
  listRecentEvents,
} from "@/db/services/telemetry";
import {
  formatDateTime,
  formatEventName,
  formatNumber,
  formatPercent,
} from "@/lib/format";
import {
  blueprintSummary,
  type ActivationBlueprint,
} from "@/lib/activation-blueprint";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import { ONBOARDING_DISMISSED_COOKIE } from "@/lib/onboarding";
import {
  resolveHubFilters,
  searchParamsToQuery,
  searchParamsToRecord,
} from "@/lib/server/hub-filters";

export const dynamic = "force-dynamic";

const FUNNEL_STAGES = [
  "Registered",
  "Attended",
  "Verified API activation",
  "Project submitted",
  "Verified project",
] as const;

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

  // Only the shell data is awaited here. The heavier metrics queries stream
  // inside the Suspense boundary below so the header and filters paint first.
  const [
    states,
    cities,
    colleges,
    campaigns,
    onboarding,
    verificationCounts,
    activationBlueprint,
  ] = await Promise.all([
    listStates(),
    listCities(),
    listColleges(),
    listCampaignOptions(membership.organisationId),
    getWorkspaceOnboardingState(membership.organisationId),
    countEventsByVerification(membership.organisationId),
    getActiveActivationDefinition(membership.organisationId),
  ]);
  const cookieStore = await cookies();
  const onboardingDismissed =
    cookieStore.get(ONBOARDING_DISMISSED_COOKIE)?.value === "1";
  const simulatedCount = verificationCounts.simulated ?? 0;

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Overview"
        description={`${membership.organisationName} · ${dateRange.label}. Every metric is calculated from stored records; missing telemetry is shown as not connected, never zero.`}
        actions={
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
            <Link href="/app/campaigns" className={buttonPrimary}>
              Create campaign
            </Link>
            <Link href="/app/integrations" className={buttonSecondary}>
              Connect integration
            </Link>
            <Link href="/app/analytics" className={buttonSecondary}>
              View analytics
            </Link>
            <Link href="/app/campaigns/quality" className={buttonSecondary}>
              Compare campaigns
            </Link>
          </div>
        }
      />

      <p className="text-sm text-ink-muted">
        Activation blueprint:{" "}
        <Link
          href="/app/settings/activation"
          className="font-medium text-indigo underline underline-offset-2"
        >
          {activationBlueprint.name}
        </Link>{" "}
        · {blueprintSummary(activationBlueprint)}
      </p>

      <DashboardFreshness
        updatedAt={new Date()}
        refreshHref={`/app${searchParamsToQuery(params)}`}
      />

      {!onboarding.allComplete && !onboardingDismissed ? (
        <OnboardingChecklist
          steps={onboarding.steps}
          completed={onboarding.completed}
          total={onboarding.total}
          dismissed={onboardingDismissed}
          compact
        />
      ) : null}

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

      <Suspense fallback={<OverviewMetricsSkeleton />}>
        <OverviewMetrics
          organisationId={membership.organisationId}
          filters={filters}
          dateRangeLabel={dateRange.label}
          activationBlueprint={activationBlueprint}
        />
      </Suspense>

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

async function OverviewMetrics({
  organisationId,
  filters,
  dateRangeLabel,
  activationBlueprint,
}: {
  organisationId: string;
  filters: HubFilters;
  dateRangeLabel: string;
  activationBlueprint: ActivationBlueprint;
}) {
  const [
    overview,
    recentEvents,
    integrations,
    statusHistory,
    productEvents,
    retention,
  ] = await Promise.all([
    getHubOverview({ ...filters, activationBlueprint }),
    listRecentEvents({
      organisationId,
      limit: 10,
    }),
    listIntegrations(organisationId),
    listAmbassadorStatusHistoryForOrg(organisationId, 8),
    countProductEvents({
      organisationId,
      from: filters.from,
      to: filters.to,
      campaignId: filters.campaignId,
    }),
    getRetentionCohorts({
      organisationId,
      from: filters.from,
      to: filters.to,
    }),
  ]);

  const totals = overview.metrics.totals;
  const telemetryConnected = overview.metrics.telemetryConnected;
  const retainedCohort = retention.cohorts.find(
    (cohort) => cohort.windowDays === 30,
  );
  const retainedDevelopers = retention.connected
    ? (retainedCohort?.retained ?? 0)
    : null;

  const funnelValues: (number | null)[] = [
    totals.uniqueRegistrations,
    totals.attendance,
    telemetryConnected ? totals.verifiedApiActivations : null,
    totals.projectSubmissions,
    totals.verifiedProjects,
  ];

  const topStates = overview.metrics.geography.states
    .filter((state) => state.stateId !== null)
    .sort(
      (a, b) =>
        b.ambassadors - a.ambassadors || b.events - a.events,
    )
    .slice(0, 5);

  return (
    <>
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Developer outcomes
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
          <MetricCard
            label="Developers acquired"
            icon="developers"
            value={totals.developersAcquired}
            detail="Unique registered participants"
            hint="Unique registered participants across events in the selected range."
          />
          <MetricCard
            label="First successful API calls"
            icon="bolt"
            value={telemetryConnected ? totals.verifiedApiActivations : null}
            detail={
              telemetryConnected
                ? "Verified integration events only"
                : "Connect an integration to observe activations"
            }
            hint="Verified integration events only. Missing telemetry is shown as not connected, never zero."
          />
          <MetricCard
            label="Repeated API users"
            icon="repeat"
            value={productEvents.connected ? productEvents.repeatedApiUsers : null}
            detail="2+ successful calls or repeated usage"
            hint="Participants with 2 or more successful API calls or repeated verified usage."
          />
          <MetricCard
            label="Verified builders"
            icon="shield"
            value={totals.verifiedBuilders ?? totals.verifiedProjects}
            detail="Human-reviewed projects"
            hint="Projects a human reviewer has approved."
          />
          <MetricCard
            label="Retained developers"
            icon="calendar"
            value={retainedDevelopers}
            detail={
              retention.connected
                ? "Day 30 cohort with verified activity"
                : "Connect an integration to observe retention"
            }
            hint="Day 30 cohort with verified activity. Incomplete observation windows are counted separately."
          />
        </div>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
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
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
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
            hint={dateRangeLabel}
          />
          <StatCard
            label="Pending / invited"
            value={totals.pendingAmbassadors}
          />
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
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

      <div className="space-y-3">
        <Funnel
          stages={FUNNEL_STAGES}
          values={funnelValues}
          title="Developer outcome funnel"
          subtitle="Registrations and attendance are tracked separately. A registration, API key or click is never counted as a successful API call."
        />
        <div className="flex flex-wrap gap-2">
          <ProvenanceBadge
            label="Verified activations require a verified integration"
            tone="green"
          />
          <ProvenanceBadge
            label="Missing telemetry is not shown as zero"
          />
        </div>
      </div>

      <SectionCard
        title="Monthly performance"
        description={`Calendar months in Asia/Kolkata · ${dateRangeLabel}.`}
      >
        <MonthlyTrendChart data={overview.metrics.monthly} />
      </SectionCard>

      <SectionCard
        title="Top ambassadors by potential score"
        description="Transparent 0-100 decision-support score with configurable weights and insufficient-data handling."
        actions={
          <Link
            href="/app/leaderboards"
            className="text-sm font-medium text-ink underline decoration-border underline-offset-2 hover:decoration-ink"
          >
            All leaderboards
          </Link>
        }
      >
        {overview.topAmbassadors.length === 0 ? (
          <EmptyState
            title="No ambassadors in this filter"
            description="Invite ambassadors or adjust the filters."
            action={
              <Link href="/app/ambassadors" className={buttonSecondary}>
                Invite ambassadors
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Top ambassadors by potential score</caption>
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Ambassador</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Location</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Score</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Evidence coverage
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Registrations
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Attendance
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Verified activations
                  </th>
                </tr>
              </thead>
              <tbody>
                {overview.topAmbassadors.map((ambassador) => (
                  <tr
                    key={ambassador.ambassadorId}
                    className="border-b border-line align-top"
                  >
                    <td className="py-2 pr-4 font-medium text-ink">
                      <Link
                        href={`/app/ambassadors/${ambassador.ambassadorId}`}
                        className="underline decoration-border underline-offset-2 hover:decoration-ink"
                      >
                        {ambassador.displayName}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-muted">
                      {[ambassador.cityName, ambassador.stateName]
                        .filter(Boolean)
                        .join(", ") || "Not provided"}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {ambassador.score}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-muted">
                      {ambassador.evidenceCoverage}%
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {ambassador.events}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {ambassador.registrations}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {ambassador.attendance}
                    </td>
                    <td className="py-2 text-right tabular-nums text-ink">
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
              className="text-sm font-medium text-ink underline decoration-border underline-offset-2 hover:decoration-ink"
            >
              Open geography explorer
            </Link>
          }
        >
          {topStates.length === 0 ? (
            <EmptyState
              title="No state data yet"
              description="Add ambassador locations or event locations to see the India distribution."
              action={
                <Link href="/app/geography" className={buttonSecondary}>
                  Open geography
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Geographic distribution</caption>
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                    <th scope="col" className="py-2 pr-4 font-medium">State / UT</th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">
                      Ambassadors
                    </th>
                    <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                    <th scope="col" className="py-2 text-right font-medium">Registrations</th>
                  </tr>
                </thead>
                <tbody>
                  {topStates.map((state) => (
                    <tr key={state.stateId} className="border-b border-line">
                      <td className="py-2 pr-4 text-ink">
                        {state.stateName}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums text-ink">
                        {state.ambassadors}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums text-ink">
                        {state.events}
                      </td>
                      <td className="py-2 text-right tabular-nums text-ink">
                        {state.registrations}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-muted">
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
              className="text-sm font-medium text-ink underline decoration-border underline-offset-2 hover:decoration-ink"
            >
              Manage integrations
            </Link>
          }
        >
          {integrations.length === 0 ? (
            <EmptyState
              title="No integrations connected"
              description="Connect a signed webhook, SDK or API usage connector to observe verified API adoption."
              action={
                <Link href="/app/integrations" className={buttonSecondary}>
                  Connect an integration
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line text-sm">
              {integrations.map((integration) => (
                <li
                  key={integration.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <div>
                    <Link
                      href={`/app/integrations/${integration.id}`}
                      className="font-medium text-ink underline decoration-border underline-offset-2 hover:decoration-ink"
                    >
                      {integration.name}
                    </Link>
                    <p className="text-xs text-muted">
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
              className="text-sm font-medium text-ink underline decoration-border underline-offset-2 hover:decoration-ink"
            >
              View all
            </Link>
          }
        >
          {recentEvents.length === 0 ? (
            <EmptyState
              title="No events yet"
              description="Send a test event or run the simulator to see activity."
              action={
                <Link href="/app/simulator" className={buttonSecondary}>
                  Open simulator
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line text-sm">
              {recentEvents.map((event) => (
                <li key={event.id} className="py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {formatEventName(event.eventName)}
                    </span>
                    <span className="text-xs text-muted">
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
                      <span className="text-xs text-muted">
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
              action={
                <Link href="/app/ambassadors" className={buttonSecondary}>
                  Open ambassadors
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-line text-sm">
              {statusHistory.map((row) => (
                <li key={row.id} className="py-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {row.displayName ?? "Ambassador"}
                    </span>
                    <span className="text-xs text-muted">
                      {formatDateTime(row.createdAt)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {row.fromStatus ?? "new"} → {row.toStatus}
                    {row.reason ? ` · ${row.reason}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </>
  );
}
