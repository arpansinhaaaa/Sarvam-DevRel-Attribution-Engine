import type { HubTotals } from "@/db/services/hub";
import type { CampaignQualityLab } from "@/db/services/quality-lab";
import { formatNumber, formatPercent } from "@/lib/format";

export type PrintProvenance = "observed" | "verified" | "derived" | "not_connected";

export type PrintMetric = {
  label: string;
  value: string;
  detail: string;
  provenance: PrintProvenance;
};

export type PrintBarRow = {
  label: string;
  value: string;
  percent: number;
  note?: string;
};

export type PrintCampaignRow = {
  name: string;
  acquired: number;
  activated: number;
  verifiedBuilders: number;
  retention: string;
  costPerActivated: string;
};

export type PrintReportModel = {
  metrics: PrintMetric[];
  funnel: PrintBarRow[];
  retention: PrintBarRow[];
  campaigns: PrintCampaignRow[];
  sources: PrintBarRow[];
  caveats: string[];
};

export type PrintRetentionInput = {
  connected: boolean;
  cohorts: Array<{
    windowDays: number;
    cohortSize: number;
    retained: number;
    retentionRate: number | null;
    incomplete: number;
  }>;
};

function percentOf(value: number, base: number): number {
  if (base <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / base) * 100)));
}

function formatCost(value: number | null, currency: string): string {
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

/**
 * Builds the print-friendly weekly report view model. Every value comes from
 * stored records; missing telemetry is shown as not connected, never as zero.
 */
export function buildPrintReportModel(input: {
  totals: HubTotals;
  telemetryConnected: boolean;
  retention: PrintRetentionInput;
  lab: CampaignQualityLab;
}): PrintReportModel {
  const { totals, telemetryConnected, retention, lab } = input;
  const day30 = retention.cohorts.find((cohort) => cohort.windowDays === 30);
  const verifiedBuilders = totals.verifiedBuilders ?? totals.verifiedProjects;

  const metrics: PrintMetric[] = [
    {
      label: "Developers acquired",
      value: formatNumber(totals.developersAcquired),
      detail: "Unique registered participants",
      provenance: "observed",
    },
    {
      label: "First successful API calls",
      value: telemetryConnected
        ? formatNumber(totals.verifiedApiActivations)
        : "Not connected",
      detail: "Verified integration events only",
      provenance: telemetryConnected ? "verified" : "not_connected",
    },
    {
      label: "Repeated API users",
      value: telemetryConnected
        ? formatNumber(totals.repeatParticipants)
        : "Not connected",
      detail: "2+ successful calls or repeated usage",
      provenance: telemetryConnected ? "derived" : "not_connected",
    },
    {
      label: "Verified builders",
      value: formatNumber(verifiedBuilders),
      detail: "Human-reviewed projects",
      provenance: "verified",
    },
    {
      label: "Retained developers",
      value: retention.connected
        ? formatNumber(day30?.retained ?? 0)
        : "Not connected",
      detail: "Day 30 cohort with verified activity",
      provenance: retention.connected ? "derived" : "not_connected",
    },
  ];

  const funnel: PrintBarRow[] = [
    {
      label: "Unique registrations",
      value: formatNumber(totals.uniqueRegistrations),
      percent: totals.uniqueRegistrations > 0 ? 100 : 0,
    },
    {
      label: "Attendance",
      value: `${formatNumber(totals.attendance)} · ${formatPercent(totals.attendanceConversion)}`,
      percent: percentOf(totals.attendance, totals.uniqueRegistrations),
    },
    {
      label: "Verified API activations",
      value: telemetryConnected
        ? `${formatNumber(totals.verifiedApiActivations)} · ${formatPercent(
            totals.attendance > 0
              ? totals.verifiedApiActivations / totals.attendance
              : null,
          )}`
        : "Not connected",
      percent: telemetryConnected
        ? percentOf(totals.verifiedApiActivations, totals.attendance)
        : 0,
    },
    {
      label: "Project submissions",
      value: `${formatNumber(totals.projectSubmissions)} · ${formatPercent(
        totals.attendance > 0
          ? totals.projectSubmissions / totals.attendance
          : null,
      )}`,
      percent: percentOf(totals.projectSubmissions, totals.attendance),
    },
    {
      label: "Verified projects",
      value: `${formatNumber(totals.verifiedProjects)} · ${formatPercent(
        totals.projectSubmissions > 0
          ? totals.verifiedProjects / totals.projectSubmissions
          : null,
      )}`,
      percent: percentOf(totals.verifiedProjects, totals.projectSubmissions),
    },
  ];

  const retentionRows: PrintBarRow[] = retention.connected
    ? retention.cohorts.map((cohort) => ({
        label: `Day ${cohort.windowDays}`,
        value: `${formatPercent(cohort.retentionRate)} · ${formatNumber(
          cohort.retained,
        )} of ${formatNumber(cohort.cohortSize)}`,
        percent:
          cohort.retentionRate === null
            ? 0
            : Math.max(0, Math.min(100, Math.round(cohort.retentionRate * 100))),
        ...(cohort.incomplete > 0
          ? {
              note: `${cohort.incomplete} incomplete observation window(s), not counted as inactive`,
            }
          : {}),
      }))
    : [];

  const campaigns: PrintCampaignRow[] = lab.campaigns.map((campaign) => ({
    name: campaign.name,
    acquired: campaign.acquiredDevelopers,
    activated: campaign.activatedDevelopers,
    verifiedBuilders: campaign.verifiedBuilders,
    retention:
      campaign.retentionRate === null
        ? "Not enough data"
        : `${formatNumber(campaign.retainedDevelopers)} of ${formatNumber(
            campaign.acquiredDevelopers,
          )}`,
    costPerActivated: formatCost(
      campaign.costPerActivatedDeveloper,
      campaign.budgetCurrency,
    ),
  }));

  const topSources = [...lab.sources]
    .sort((a, b) => b.activatedDevelopers - a.activatedDevelopers)
    .slice(0, 5);
  const maxSourceActivations = topSources[0]?.activatedDevelopers ?? 0;
  const sources: PrintBarRow[] = topSources.map((source) => ({
    label: source.label,
    value: `${formatNumber(source.activatedDevelopers)} activated`,
    percent: percentOf(source.activatedDevelopers, maxSourceActivations),
  }));

  const caveats: string[] = [
    "Verified API activations and retention use integration-verified events only.",
    "Simulated demo events are labelled and excluded from these numbers.",
    "Missing telemetry is shown as not connected, never as zero.",
    "Project verification is human-reviewed. GitHub activity is supporting evidence, not proof of quality.",
    "Incomplete retention windows are counted separately and never treated as inactive.",
  ];
  if (!telemetryConnected) {
    caveats.push("API telemetry is not connected in this workspace.");
  }

  return { metrics, funnel, retention: retentionRows, campaigns, sources, caveats };
}
