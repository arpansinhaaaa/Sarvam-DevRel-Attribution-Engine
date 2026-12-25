import { describe, expect, it } from "vitest";
import {
  buildCoworkPrompt,
  buildWeeklyReport,
  type WeeklyReportInput,
} from "../../src/lib/cowork";

function baseInput(overrides: Partial<WeeklyReportInput> = {}): WeeklyReportInput {
  return {
    organisationName: "Mobrio Studio",
    period: {
      from: "2026-12-18T00:00:00.000Z",
      to: "2026-12-25T00:00:00.000Z",
      label: "Last 7 days",
    },
    totals: {
      totalAmbassadors: 20,
      activeAmbassadors: 16,
      inactiveAmbassadors: 1,
      pendingAmbassadors: 2,
      suspendedAmbassadors: 1,
      archivedAmbassadors: 0,
      newlyOnboarded: 3,
      events: 4,
      registrations: 120,
      uniqueRegistrations: 100,
      attendance: 80,
      attendanceConversion: 0.8,
      developersAcquired: 100,
      verifiedApiActivations: 12,
      projectSubmissions: 5,
      verifiedProjects: 3,
      repeatParticipants: 7,
      referrals: 2,
    },
    telemetryConnected: true,
    topAmbassadors: [
      {
        displayName: "Asha Rao",
        score: 82.5,
        evidenceCoverage: 100,
        events: 2,
        registrations: 60,
        attendance: 50,
        verifiedApiActivations: 8,
      },
    ],
    retention: {
      connected: true,
      cohorts: [
        {
          windowDays: 30,
          cohortSize: 10,
          retained: 6,
          retentionRate: 0.6,
          incomplete: 2,
        },
      ],
    },
    generatedAt: new Date("2026-12-25T10:00:00.000Z"),
    ...overrides,
  };
}

describe("buildWeeklyReport", () => {
  it("keeps verified activations as null when telemetry is not connected", () => {
    const report = buildWeeklyReport(
      baseInput({ telemetryConnected: false }),
    );
    expect(report.summary.verifiedApiActivations).toBeNull();
    expect(report.dataQuality.telemetryConnected).toBe(false);
    expect(report.notes.some((note) => note.includes("not connected"))).toBe(
      true,
    );
  });

  it("includes grounded numbers and incomplete retention note", () => {
    const report = buildWeeklyReport(baseInput());
    expect(report.reportType).toBe("weekly_devrel_report");
    expect(report.summary.attendanceConversionPercent).toBe(80);
    expect(report.summary.verifiedApiActivations).toBe(12);
    expect(report.topAmbassadors[0]?.displayName).toBe("Asha Rao");
    expect(report.notes.some((note) => note.includes("incomplete retention"))).toBe(
      true,
    );
    expect(report.generatedAt).toBe("2026-12-25T10:00:00.000Z");
  });

  it("does not add a telemetry note when telemetry is connected", () => {
    const report = buildWeeklyReport(baseInput());
    expect(report.notes.some((note) => note.includes("not connected"))).toBe(
      false,
    );
  });
});

describe("buildCoworkPrompt", () => {
  it("tells the agent to use only the provided data", () => {
    const report = buildWeeklyReport(baseInput());
    const prompt = buildCoworkPrompt(report);
    expect(prompt).toContain("Mobrio Studio");
    expect(prompt).toContain("Do not invent numbers");
    expect(prompt).toContain("Never treat it as zero");
    expect(prompt).toContain('"reportType": "weekly_devrel_report"');
    expect(prompt).toContain("Do not approve, reject or rank people");
  });
});
