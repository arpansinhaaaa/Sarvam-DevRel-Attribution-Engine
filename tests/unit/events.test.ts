import { describe, expect, it } from "vitest";
import {
  buildEventReviewDraft,
  canTransitionEventStatus,
  crossCheckEventReportCounts,
  evaluateEventReportEvidence,
  EVENT_REVIEW_RUBRIC_VERSION,
  eventTypeLabel,
  isOfficialEventStatus,
  isVerifiedApiActivation,
} from "../../src/lib/events";


describe("event workflow", () => {
  it("allows only valid status transitions", () => {
    expect(canTransitionEventStatus("draft", "submitted")).toBe(true);
    expect(canTransitionEventStatus("submitted", "approved")).toBe(true);
    expect(canTransitionEventStatus("approved", "completed")).toBe(true);
    expect(canTransitionEventStatus("draft", "approved")).toBe(false);
    expect(canTransitionEventStatus("cancelled", "approved")).toBe(false);
  });

  it("treats only approved and completed events as official", () => {
    expect(isOfficialEventStatus("approved")).toBe(true);
    expect(isOfficialEventStatus("completed")).toBe(true);
    expect(isOfficialEventStatus("draft")).toBe(false);
    expect(isOfficialEventStatus("submitted")).toBe(false);
    expect(isOfficialEventStatus("rejected")).toBe(false);
    expect(isOfficialEventStatus("cancelled")).toBe(false);
  });

  it("labels known and custom event types", () => {
    expect(eventTypeLabel("college_session")).toBe("College session");
    expect(eventTypeLabel("custom_bootcamp")).toBe("custom bootcamp");
  });
});

describe("telemetry truth", () => {
  it("counts only verified integration or admin activation events", () => {
    expect(
      isVerifiedApiActivation({
        eventName: "first_api_call_succeeded",
        sourceType: "integration",
        verificationStatus: "integration_verified",
      }),
    ).toBe(true);
    expect(
      isVerifiedApiActivation({
        eventName: "first_api_call_succeeded",
        sourceType: "admin",
        verificationStatus: "admin_verified",
      }),
    ).toBe(true);
  });

  it("rejects simulated, imported and participant-reported activations", () => {
    for (const [sourceType, verificationStatus] of [
      ["simulated", "simulated"],
      ["import", "imported"],
      ["participant_report", "participant_reported"],
      ["native", "observed"],
      ["integration", "simulated"],
    ]) {
      expect(
        isVerifiedApiActivation({
          eventName: "first_api_call_succeeded",
          sourceType,
          verificationStatus,
        }),
      ).toBe(false);
    }
  });

  it("rejects non-activation event names", () => {
    expect(
      isVerifiedApiActivation({
        eventName: "api_key_created",
        sourceType: "integration",
        verificationStatus: "integration_verified",
      }),
    ).toBe(false);
  });
});

describe("event report review rubric", () => {
  const completeEvidence = {
    agendaUrl: "https://example.com/agenda",
    attendanceExportUrl: "https://example.com/attendance.csv",
    photosUrls: ["https://example.com/photo.jpg"],
    reportText:
      "The workshop covered API fundamentals and every attendee completed the hands-on lab.",
    projectLinks: ["https://github.com/example/project"],
  };

  it("marks every rubric item present for complete evidence", () => {
    const rubric = evaluateEventReportEvidence({
      evidence: completeEvidence,
      reportText: completeEvidence.reportText,
    });
    expect(rubric.every((item) => item.present)).toBe(true);
  });

  it("marks missing evidence items absent", () => {
    const rubric = evaluateEventReportEvidence({
      evidence: {},
      reportText: "Too short",
    });
    expect(rubric.every((item) => !item.present)).toBe(true);
  });

  it("flags claims above tracked records", () => {
    const checks = crossCheckEventReportCounts(
      {
        attendanceCount: 50,
        newDevelopersCount: 50,
        activatedDevelopersCount: 5,
        projectSubmissionsCount: 2,
        verifiedProjectsCount: 1,
      },
      {
        registrations: 40,
        attendance: 30,
        verifiedApiActivations: 0,
        projectSubmissions: 2,
        verifiedProjects: 1,
      },
    );
    const byKey = Object.fromEntries(checks.map((check) => [check.key, check]));
    expect(byKey.attendance.consistent).toBe(false);
    expect(byKey.new_developers.consistent).toBe(false);
    expect(byKey.activated_developers.consistent).toBe(false);
    expect(byKey.project_submissions.consistent).toBe(true);
    expect(byKey.verified_projects.consistent).toBe(true);
  });

  it("recommends approval for complete, consistent reports", () => {
    const draft = buildEventReviewDraft({
      evidence: completeEvidence,
      reportText: completeEvidence.reportText,
      claimed: {
        attendanceCount: 20,
        newDevelopersCount: 10,
        activatedDevelopersCount: 0,
        projectSubmissionsCount: 1,
        verifiedProjectsCount: 0,
      },
      tracked: {
        registrations: 25,
        attendance: 20,
        verifiedApiActivations: 0,
        projectSubmissions: 1,
        verifiedProjects: 0,
      },
    });
    expect(draft.recommendation).toBe("approve");
    expect(draft.confidence).toBe(1);
    expect(draft.rubricVersion).toBe(EVENT_REVIEW_RUBRIC_VERSION);
    expect(draft.liveModelCall).toBe(false);
    expect(draft.modelId).toBe("deterministic-fallback");
    expect(draft.summary).toContain("no live model call");
  });

  it("requests more evidence when critical evidence is missing", () => {
    const draft = buildEventReviewDraft({
      evidence: { agendaUrl: "https://example.com/agenda" },
      reportText: "Short",
      claimed: {
        attendanceCount: 0,
        newDevelopersCount: 0,
        activatedDevelopersCount: 0,
        projectSubmissionsCount: 0,
        verifiedProjectsCount: 0,
      },
      tracked: {
        registrations: 0,
        attendance: 0,
        verifiedApiActivations: 0,
        projectSubmissions: 0,
        verifiedProjects: 0,
      },
    });
    expect(draft.recommendation).toBe("needs_more_evidence");
    expect(draft.confidence).toBeLessThan(0.5);
  });

  it("requests changes when claims exceed tracked records", () => {
    const draft = buildEventReviewDraft({
      evidence: completeEvidence,
      reportText: completeEvidence.reportText,
      claimed: {
        attendanceCount: 100,
        newDevelopersCount: 10,
        activatedDevelopersCount: 0,
        projectSubmissionsCount: 1,
        verifiedProjectsCount: 0,
      },
      tracked: {
        registrations: 25,
        attendance: 20,
        verifiedApiActivations: 0,
        projectSubmissions: 1,
        verifiedProjects: 0,
      },
    });
    expect(draft.recommendation).toBe("request_changes");
    expect(draft.confidence).toBeLessThan(1);
  });
});
