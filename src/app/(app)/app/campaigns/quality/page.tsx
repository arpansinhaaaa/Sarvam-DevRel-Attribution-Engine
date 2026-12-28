import Link from "next/link";
import DashboardFreshness from "@/components/dashboard-freshness";
import HubFilterForm from "@/components/hub-filter-form";
import { QualityBarChart } from "@/components/quality-lab-bars";
import {
  Alert,
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatCard,
  buttonSecondary,
} from "@/components/ui";
import { getCampaignQualityLab } from "@/db/services/quality-lab";
import {
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import { blueprintSummary } from "@/lib/activation-blueprint";
import { formatNumber, formatPercent } from "@/lib/format";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import {
  resolveHubFilters,
  searchParamsToQuery,
  searchParamsToRecord,
} from "@/lib/server/hub-filters";

export const dynamic = "force-dynamic";

function formatCost(
  value: number | null,
  currency: string,
): string {
  if (value === null) return "Not enough data";
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${Math.round(value)}`;
  }
}

export default async function CampaignQualityLabPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Campaign Quality Lab" />;
  }

  const params = await searchParams;
  const { dateRange, filters } = resolveHubFilters({
    organisationId: membership.organisationId,
    params: searchParamsToRecord(params),
    defaultPreset: "last_90",
  });

  const [lab, states, cities, colleges, campaigns] = await Promise.all([
    getCampaignQualityLab({
      organisationId: membership.organisationId,
      from: filters.from,
      to: filters.to,
    }),
    listStates(),
    listCities(),
    listColleges(),
    listCampaignOptions(membership.organisationId),
  ]);

  const totals = lab.campaigns.reduce(
    (acc, row) => ({
      acquired: acc.acquired + row.acquiredDevelopers,
      activated: acc.activated + row.activatedDevelopers,
      builders: acc.builders + row.verifiedBuilders,
      retained: acc.retained + row.retainedDevelopers,
    }),
    { acquired: 0, activated: 0, builders: 0, retained: 0 },
  );

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Campaign Quality Lab"
        description={`${membership.organisationName} · ${dateRange.label}. Compare campaigns by activated developers, verified builders, repeat API users and retention, not registration volume.`}
        actions={
          <Link
            href="/app/campaigns"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Back to campaigns
          </Link>
        }
      />

      <p className="text-sm text-ink-muted">
        Activation blueprint:{" "}
        <Link
          href="/app/settings/activation"
          className="font-medium text-indigo underline underline-offset-2"
        >
          {lab.blueprint.name}
        </Link>{" "}
        · {blueprintSummary(lab.blueprint)}
      </p>

      <DashboardFreshness
        updatedAt={new Date()}
        refreshHref={`/app/campaigns/quality${searchParamsToQuery(params)}`}
      />

      <Alert tone={lab.comparable ? "info" : "warning"}>
        {lab.comparabilityNote}
      </Alert>

      <HubFilterForm
        action="/app/campaigns/quality"
        dateRange={dateRange}
        states={states}
        cities={cities}
        colleges={colleges}
        campaigns={campaigns}
        selected={{
          stateId: filters.stateId ?? "",
          cityId: filters.cityId ?? "",
          collegeId: filters.collegeId ?? "",
          campaignId: filters.campaignId ?? "",
        }}
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Acquired developers" value={totals.acquired} />
        <StatCard label="Activated developers" value={totals.activated} />
        <StatCard label="Verified builders" value={totals.builders} />
        <StatCard label="Retained developers" value={totals.retained} />
      </section>

      <SectionCard
        title="Campaign comparison"
        description="Outcomes per campaign. Cost per activated developer appears only when a campaign has a budget and at least one activated developer."
      >
        {lab.campaigns.length === 0 ? (
          <EmptyState
            title="No campaigns yet"
            description="Create a campaign and connect a source to compare developer outcomes."
            action={
              <Link href="/app/campaigns" className={buttonSecondary}>
                Open campaigns
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Campaign comparison</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Campaign
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Type
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Acquired
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Activated
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Activation rate
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Repeat API users
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Verified builders
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Builder conversion
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Retained
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Cost per activated
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Comparable
                  </th>
                </tr>
              </thead>
              <tbody>
                {lab.campaigns.map((row) => (
                  <tr key={row.id} className="border-b border-line align-top">
                    <td className="py-2 pr-4 font-medium text-ink">
                      <Link
                        href={`/app/campaigns/${row.id}`}
                        className="underline decoration-line underline-offset-2 hover:decoration-ink"
                      >
                        {row.name}
                      </Link>
                      <span className="block text-xs font-normal text-ink-muted">
                        {row.blueprintName}
                      </span>
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">
                      {row.campaignType}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.acquiredDevelopers)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.activatedDevelopers)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatPercent(row.activationRate)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.repeatApiUsers)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.verifiedBuilders)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatPercent(row.builderConversion)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.retainedDevelopers)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatCost(row.costPerActivatedDeveloper, row.budgetCurrency)}
                    </td>
                    <td className="py-2 text-xs text-ink-muted">
                      {row.comparable ? "Yes" : "No"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="grid gap-4 lg:grid-cols-3">
        <QualityBarChart
          id="activation-rate-chart"
          title="Activation rate"
          description="Activated developers divided by acquired developers."
          rows={lab.campaigns.map((row) => ({
            label: row.name,
            value: row.activationRate,
            detail: `${row.activatedDevelopers} of ${row.acquiredDevelopers} acquired`,
          }))}
          formatValue={(value) => formatPercent(value)}
        />
        <QualityBarChart
          id="builder-conversion-chart"
          title="Builder conversion"
          description="Verified builders divided by activated developers."
          rows={lab.campaigns.map((row) => ({
            label: row.name,
            value: row.builderConversion,
            detail: `${row.verifiedBuilders} verified builders`,
          }))}
          formatValue={(value) => formatPercent(value)}
        />
        <QualityBarChart
          id="retention-cohort-chart"
          title="Retention cohorts"
          description="Activated developers with verified activity after the window. Incomplete cohorts are excluded."
          rows={
            lab.retentionConnected
              ? lab.retentionCohorts.map((cohort) => ({
                  label: `Day ${cohort.windowDays}`,
                  value: cohort.retentionRate,
                  detail: `${cohort.retained} of ${cohort.cohortSize} retained${
                    cohort.incomplete > 0
                      ? ` · ${cohort.incomplete} still inside the window`
                      : ""
                  }`,
                }))
              : []
          }
          formatValue={(value) => formatPercent(value)}
        />
      </div>

      <SectionCard
        title="Campaign type comparison"
        description="Grouped by campaign type so you can compare programme formats."
      >
        {lab.byType.length === 0 ? (
          <EmptyState
            title="No campaign types yet"
            description="Create campaigns to compare programme formats."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Campaign type comparison</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Type
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Campaigns
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Activated
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Activation rate
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Verified builders
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Builder conversion
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Retained
                  </th>
                </tr>
              </thead>
              <tbody>
                {lab.byType.map((row) => (
                  <tr key={row.campaignType} className="border-b border-line">
                    <td className="py-2 pr-4 font-medium text-ink">
                      {row.campaignType}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {row.campaignCount}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.activatedDevelopers)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatPercent(row.activationRate)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.verifiedBuilders)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatPercent(row.builderConversion)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-ink">
                      {formatNumber(row.retainedDevelopers)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Source comparison"
        description="Tracked sources ranked by activated developers. A click is never counted as activation."
      >
        {lab.sources.length === 0 ? (
          <EmptyState
            title="No tracked sources yet"
            description="Add a source to a campaign to compare channels."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Source comparison</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Source
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Campaign
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Channel
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Acquired
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Activated
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Activation rate
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Verified builders
                  </th>
                  <th scope="col" className="py-2 text-right font-medium">
                    Retained
                  </th>
                </tr>
              </thead>
              <tbody>
                {lab.sources.map((row) => (
                  <tr key={row.id} className="border-b border-line">
                    <td className="py-2 pr-4 font-medium text-ink">
                      {row.label}
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">
                      {row.campaignName}
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">
                      {row.channel ?? "-"}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.acquiredDevelopers)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.activatedDevelopers)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatPercent(row.activationRate)}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {formatNumber(row.verifiedBuilders)}
                    </td>
                    <td className="py-2 text-right tabular-nums text-ink">
                      {formatNumber(row.retainedDevelopers)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
