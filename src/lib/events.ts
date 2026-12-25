import type {
  EventEvidence,
  EventReviewAgentResult,
  EventReviewCrossCheck,
  EventReviewRubricItem,
} from "@/db/schema/events";

/** Sensible default event types. The database stores event_type as text so
 * organisations can add custom types without a migration. */
export const EVENT_TYPES = [
  { value: "workshop", label: "Workshop" },
  { value: "meetup", label: "Meetup" },
  { value: "hackathon", label: "Hackathon" },
  { value: "buildathon", label: "Buildathon" },
  { value: "webinar", label: "Webinar" },
  { value: "college_session", label: "College session" },
  { value: "study_group", label: "Study group" },
  { value: "community_event", label: "Community event" },
  { value: "conference", label: "Conference" },
  { value: "other", label: "Other" },
] as const;

export const EVENT_TYPE_VALUES = EVENT_TYPES.map((type) => type.value);

export function eventTypeLabel(value: string): string {
  const match = EVENT_TYPES.find((type) => type.value === value);
  return match ? match.label : value.replaceAll("_", " ");
}

export const EVENT_STATUSES = [
  "draft",
  "submitted",
  "approved",
  "rejected",
  "completed",
  "cancelled",
] as const;

export type EventStatus = (typeof EVENT_STATUSES)[number];

/**
 * Allowed event workflow transitions. Requesting changes returns an event
 * to draft so the organiser can revise it; every transition is audited.
 */
export const EVENT_STATUS_TRANSITIONS: Record<EventStatus, EventStatus[]> = {
  draft: ["submitted", "cancelled"],
  submitted: ["approved", "rejected", "draft", "cancelled"],
  approved: ["completed", "cancelled"],
  rejected: ["draft", "cancelled"],
  completed: ["approved"],
  cancelled: [],
};

export function canTransitionEventStatus(
  from: EventStatus,
  to: EventStatus,
): boolean {
  return EVENT_STATUS_TRANSITIONS[from].includes(to);
}

/**
 * Official performance metrics only include approved or completed events.
 * Draft, rejected and cancelled events stay out of dashboards and
 * leaderboards.
 */
export function isOfficialEventStatus(status: EventStatus): boolean {
  return status === "approved" || status === "completed";
}

/**
 * Telemetry truth: an API activation counts only when it came from an
 * authorised company integration or an admin-verified source. Simulated,
 * imported and participant-reported events never count as verified API
 * activation.
 */
export function isVerifiedApiActivation(input: {
  eventName: string;
  sourceType: string;
  verificationStatus: string;
}): boolean {
  if (input.eventName !== "first_api_call_succeeded") {
    return false;
  }
  if (input.verificationStatus === "integration_verified") {
    return input.sourceType === "integration";
  }
  if (input.verificationStatus === "admin_verified") {
    return input.sourceType === "admin";
  }
  return false;
}

export const EVENT_REVIEW_RUBRIC_VERSION = "event-report-rubric-v1";

export const EVENT_REVIEW_RUBRIC = [
  { key: "agenda", label: "Agenda", weight: 15 },
  { key: "attendance_export", label: "Attendance export", weight: 25 },
  { key: "photos_or_recording", label: "Photos or recording", weight: 20 },
  { key: "report_text", label: "Report text", weight: 25 },
  { key: "project_links", label: "Project links", weight: 15 },
] as const;

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

/** Checks evidence completeness against the visible rubric. */
export function evaluateEventReportEvidence(input: {
  evidence?: EventEvidence | null;
  reportText?: string | null;
  lessonsLearned?: string | null;
}): EventReviewRubricItem[] {
  const evidence = input.evidence ?? {};
  const reportText = input.reportText?.trim() ?? "";
  const lessons = input.lessonsLearned?.trim() ?? "";

  const present: Record<string, boolean> = {
    agenda: hasText(evidence.agendaUrl),
    attendance_export: hasText(evidence.attendanceExportUrl),
    photos_or_recording:
      (evidence.photosUrls?.filter(hasText).length ?? 0) > 0 ||
      hasText(evidence.recordingUrl),
    report_text: reportText.length >= 40 || lessons.length >= 40,
    project_links: (evidence.projectLinks?.filter(hasText).length ?? 0) > 0,
  };

  return EVENT_REVIEW_RUBRIC.map((item) => ({
    key: item.key,
    label: item.label,
    weight: item.weight,
    present: present[item.key] ?? false,
  }));
}

export type EventReportClaimedCounts = {
  attendanceCount: number;
  newDevelopersCount: number;
  activatedDevelopersCount: number;
  projectSubmissionsCount: number;
  verifiedProjectsCount: number;
};

export type EventReportTrackedCounts = {
  registrations: number;
  attendance: number;
  verifiedApiActivations: number;
  projectSubmissions: number;
  verifiedProjects: number;
};

/**
 * Cross-checks claimed report numbers against tracked records. A claim
 * above what the platform observed is flagged for the human reviewer; it
 * is never silently accepted or silently corrected.
 */
export function crossCheckEventReportCounts(
  claimed: EventReportClaimedCounts,
  tracked: EventReportTrackedCounts,
): EventReviewCrossCheck[] {
  const checks: EventReviewCrossCheck[] = [
    {
      key: "attendance",
      label: "Attendance",
      claimed: claimed.attendanceCount,
      tracked: tracked.attendance,
      consistent: claimed.attendanceCount <= tracked.attendance,
      note:
        claimed.attendanceCount <= tracked.attendance
          ? "Claimed attendance is within tracked check-ins."
          : "Claimed attendance exceeds tracked check-ins.",
    },
    {
      key: "new_developers",
      label: "New developers acquired",
      claimed: claimed.newDevelopersCount,
      tracked: tracked.registrations,
      consistent: claimed.newDevelopersCount <= tracked.registrations,
      note:
        claimed.newDevelopersCount <= tracked.registrations
          ? "Claimed new developers is within tracked registrations."
          : "Claimed new developers exceeds tracked registrations.",
    },
    {
      key: "activated_developers",
      label: "Activated developers",
      claimed: claimed.activatedDevelopersCount,
      tracked: tracked.verifiedApiActivations,
      consistent:
        claimed.activatedDevelopersCount <= tracked.verifiedApiActivations,
      note:
        claimed.activatedDevelopersCount <= tracked.verifiedApiActivations
          ? "Claimed activations are within verified API activation events."
          : "Claimed activations exceed verified API activation events. Verified telemetry is required before counting activations.",
    },
    {
      key: "project_submissions",
      label: "Project submissions",
      claimed: claimed.projectSubmissionsCount,
      tracked: tracked.projectSubmissions,
      consistent:
        claimed.projectSubmissionsCount <= tracked.projectSubmissions,
      note:
        claimed.projectSubmissionsCount <= tracked.projectSubmissions
          ? "Claimed project submissions are within tracked submissions."
          : "Claimed project submissions exceed tracked submissions.",
    },
    {
      key: "verified_projects",
      label: "Verified projects",
      claimed: claimed.verifiedProjectsCount,
      tracked: tracked.verifiedProjects,
      consistent: claimed.verifiedProjectsCount <= tracked.verifiedProjects,
      note:
        claimed.verifiedProjectsCount <= tracked.verifiedProjects
          ? "Claimed verified projects are within reviewed projects."
          : "Claimed verified projects exceed reviewed projects.",
    },
  ];
  return checks;
}

/**
 * Deterministic review draft used when no Sarvam credentials are
 * configured, and as the grounded basis for a live model summary. The
 * agent never approves or rejects; it only recommends.
 */
export function buildEventReviewDraft(input: {
  evidence?: EventEvidence | null;
  reportText?: string | null;
  lessonsLearned?: string | null;
  claimed: EventReportClaimedCounts;
  tracked: EventReportTrackedCounts;
  modelId?: string;
  liveModelCall?: boolean;
}): EventReviewAgentResult {
  const rubric = evaluateEventReportEvidence(input);
  const crossChecks = crossCheckEventReportCounts(input.claimed, input.tracked);

  const completeness =
    rubric.reduce((sum, item) => sum + (item.present ? item.weight : 0), 0) /
    100;
  const inconsistent = crossChecks.filter((check) => !check.consistent);
  const missing = rubric.filter((item) => !item.present);
  const criticalMissing = missing.filter(
    (item) => item.key === "attendance_export" || item.key === "report_text",
  );

  let recommendation: EventReviewAgentResult["recommendation"];
  if (criticalMissing.length > 0 || completeness < 0.5) {
    recommendation = "needs_more_evidence";
  } else if (inconsistent.length > 0) {
    recommendation = "request_changes";
  } else if (completeness >= 0.8) {
    recommendation = "approve";
  } else {
    recommendation = "needs_more_evidence";
  }

  const confidence = Math.max(
    0,
    Math.min(1, completeness * (inconsistent.length > 0 ? 0.7 : 1)),
  );

  const reasons: string[] = [];
  if (missing.length > 0) {
    reasons.push(
      `Missing evidence: ${missing.map((item) => item.label).join(", ")}.`,
    );
  } else {
    reasons.push("All rubric evidence items are present.");
  }
  for (const check of inconsistent) {
    reasons.push(check.note);
  }
  if (inconsistent.length === 0) {
    reasons.push("Claimed numbers are within tracked records.");
  }

  const liveModelCall = input.liveModelCall ?? false;
  const summary = liveModelCall
    ? `Rubric completeness ${Math.round(completeness * 100)}%. ${reasons.join(" ")}`
    : `Deterministic rubric check (no live model call). Rubric completeness ${Math.round(completeness * 100)}%. ${reasons.join(" ")}`;

  return {
    recommendation,
    confidence: Number(confidence.toFixed(2)),
    rubricVersion: EVENT_REVIEW_RUBRIC_VERSION,
    modelId: input.modelId ?? "deterministic-fallback",
    liveModelCall,
    rubric,
    crossChecks,
    reasons,
    summary,
  };
}
