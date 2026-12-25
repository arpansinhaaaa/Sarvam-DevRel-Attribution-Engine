import type { HubTotals } from "@/db/services/hub";
import {
  COWORK_DASHBOARD_URL,
  MANAGED_AGENTS_BASE_URL,
} from "@/lib/sarvam/models";

/**
 * Sarvam CoWork is the agent workspace at indus.sarvam.ai/indus.
 * The code-facing sibling is the Managed Agents REST API. Both can call
 * this app's signed webhook endpoint to send results back into the
 * canonical event pipeline.
 */
export { COWORK_DASHBOARD_URL, MANAGED_AGENTS_BASE_URL };
export const MANAGED_AGENTS_ORIGIN_HEADER = "X-Panja-Origin";
export const MANAGED_AGENTS_ORIGIN_VALUE = "managed_agents";

export type WeeklyReportInput = {
  organisationName: string;
  period: { from: string; to: string; label: string };
  totals: HubTotals;
  telemetryConnected: boolean;
  topAmbassadors: Array<{
    displayName: string;
    score: number;
    evidenceCoverage: number;
    events: number;
    registrations: number;
    attendance: number;
    verifiedApiActivations: number;
  }>;
  retention: {
    connected: boolean;
    cohorts: Array<{
      windowDays: number;
      cohortSize: number;
      retained: number;
      retentionRate: number | null;
      incomplete: number;
    }>;
  };
  generatedAt?: Date;
};

export type WeeklyReport = {
  reportType: "weekly_devrel_report";
  generatedAt: string;
  organisation: string;
  period: { from: string; to: string; label: string };
  dataQuality: {
    telemetryConnected: boolean;
    simulatedDataExcluded: true;
  };
  summary: {
    totalAmbassadors: number;
    activeAmbassadors: number;
    events: number;
    uniqueRegistrations: number;
    attendance: number;
    attendanceConversionPercent: number | null;
    verifiedApiActivations: number | null;
    projectSubmissions: number;
    verifiedProjects: number;
  };
  topAmbassadors: WeeklyReportInput["topAmbassadors"];
  retention: WeeklyReportInput["retention"];
  notes: string[];
};

/**
 * Builds a plain, grounded weekly report payload. Missing telemetry is
 * represented as null, never as zero, so the CoWork agent cannot mistake
 * "not connected" for "no activity".
 */
export function buildWeeklyReport(input: WeeklyReportInput): WeeklyReport {
  const generatedAt = (input.generatedAt ?? new Date()).toISOString();
  const notes: string[] = [
    "Every number comes from stored records in this workspace.",
    "Simulated demo events are excluded from this report.",
  ];
  if (!input.telemetryConnected) {
    notes.push(
      "API telemetry is not connected. Verified API activations and retention are shown as not connected, not zero.",
    );
  }
  if (input.retention.connected) {
    const incomplete = input.retention.cohorts.reduce(
      (sum, cohort) => sum + cohort.incomplete,
      0,
    );
    if (incomplete > 0) {
      notes.push(
        `${incomplete} developer(s) have an incomplete retention window and are not counted as inactive.`,
      );
    }
  }

  return {
    reportType: "weekly_devrel_report",
    generatedAt,
    organisation: input.organisationName,
    period: input.period,
    dataQuality: {
      telemetryConnected: input.telemetryConnected,
      simulatedDataExcluded: true,
    },
    summary: {
      totalAmbassadors: input.totals.totalAmbassadors,
      activeAmbassadors: input.totals.activeAmbassadors,
      events: input.totals.events,
      uniqueRegistrations: input.totals.uniqueRegistrations,
      attendance: input.totals.attendance,
      attendanceConversionPercent:
        input.totals.attendanceConversion === null
          ? null
          : Math.round(input.totals.attendanceConversion * 1000) / 10,
      verifiedApiActivations: input.telemetryConnected
        ? input.totals.verifiedApiActivations
        : null,
      projectSubmissions: input.totals.projectSubmissions,
      verifiedProjects: input.totals.verifiedProjects,
    },
    topAmbassadors: input.topAmbassadors,
    retention: input.retention,
    notes,
  };
}

/**
 * Prompt for a CoWork weekly report agent. The agent drafts for human
 * review only; it never approves or rejects anything.
 */
export function buildCoworkPrompt(report: WeeklyReport): string {
  return [
    `You are the weekly DevRel report agent for ${report.organisation}.`,
    "Use only the JSON data below. Do not invent numbers or names.",
    'If a value is null or marked "not connected", say it is not connected. Never treat it as zero.',
    "Draft a short weekly report for a human to review with these sections:",
    "1. Highlights",
    "2. Ambassador performance",
    "3. Developer outcomes",
    "4. Retention",
    "5. Data gaps",
    "6. Suggested next actions",
    "Keep the language simple. Do not approve, reject or rank people as good or bad.",
    "Return plain text.",
    "",
    "DATA:",
    JSON.stringify(report, null, 2),
  ].join("\n");
}
