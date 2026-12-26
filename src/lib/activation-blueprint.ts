import { CANONICAL_EVENT_NAMES } from "@/lib/canonical-events";

/**
 * The Activation Blueprint describes what "activated", "builder" and
 * "retained" mean for an organisation. Metrics read the saved blueprint so
 * every dashboard uses the same definition.
 */
export type BuilderCriteria = {
  /** "approved" needs an approved project; "any" counts any submission. */
  projectStatus: "approved" | "any";
};

export type RetentionCriteria = {
  /** Days after activation when returning verified activity counts. */
  windowDays: number;
  /** Canonical event names that count as returning activity. */
  activityEvents: string[];
};

export type VerificationRules = {
  /** Only integration_verified or admin_verified events count. */
  requireVerified: boolean;
};

export type ActivationBlueprint = {
  id: string | null;
  name: string;
  requiredEvents: string[];
  supportingEvents: string[];
  timeWindowDays: number;
  builderCriteria: BuilderCriteria;
  retentionCriteria: RetentionCriteria;
  verificationRules: VerificationRules;
  isDefault: boolean;
};

export const BUILDER_PROJECT_STATUSES = ["approved", "any"] as const;
export const RETENTION_WINDOW_OPTIONS = [7, 30, 60, 90] as const;
export const RETENTION_ACTIVITY_EVENTS = [
  "api_call_succeeded",
  "repeated_api_usage",
  "first_api_call_succeeded",
  "developer_returned",
] as const;

export const DEFAULT_ACTIVATION_BLUEPRINT: ActivationBlueprint = {
  id: null,
  name: "First API call within 30 days",
  requiredEvents: ["first_api_call_succeeded"],
  supportingEvents: ["api_key_created"],
  timeWindowDays: 30,
  builderCriteria: { projectStatus: "approved" },
  retentionCriteria: {
    windowDays: 30,
    activityEvents: [
      "api_call_succeeded",
      "repeated_api_usage",
      "first_api_call_succeeded",
    ],
  },
  verificationRules: { requireVerified: true },
  isDefault: true,
};

const CANONICAL_EVENT_SET = new Set<string>(CANONICAL_EVENT_NAMES);

function clampWindow(value: unknown, fallback: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(365, Math.max(1, Math.round(parsed)));
}

export function normalizeBuilderCriteria(value: unknown): BuilderCriteria {
  const record =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  return {
    projectStatus: record.projectStatus === "any" ? "any" : "approved",
  };
}

export function normalizeRetentionCriteria(
  value: unknown,
): RetentionCriteria {
  const record =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const rawEvents = Array.isArray(record.activityEvents)
    ? record.activityEvents.filter(
        (event): event is string =>
          typeof event === "string" && CANONICAL_EVENT_SET.has(event),
      )
    : [];
  return {
    windowDays: clampWindow(
      record.windowDays,
      DEFAULT_ACTIVATION_BLUEPRINT.retentionCriteria.windowDays,
    ),
    activityEvents:
      rawEvents.length > 0
        ? Array.from(new Set(rawEvents))
        : [...DEFAULT_ACTIVATION_BLUEPRINT.retentionCriteria.activityEvents],
  };
}

export function normalizeVerificationRules(value: unknown): VerificationRules {
  const record =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  return {
    requireVerified: record.requireVerified !== false,
  };
}

export function blueprintFromRow(row: {
  id: string;
  name: string;
  requiredEvents: string[];
  supportingEvents: string[];
  timeWindowDays: number;
  builderCriteria: Record<string, unknown> | null;
  retentionCriteria: Record<string, unknown> | null;
  verificationRules: Record<string, unknown> | null;
}): ActivationBlueprint {
  return {
    id: row.id,
    name: row.name,
    requiredEvents: row.requiredEvents,
    supportingEvents: row.supportingEvents,
    timeWindowDays: row.timeWindowDays,
    builderCriteria: normalizeBuilderCriteria(row.builderCriteria),
    retentionCriteria: normalizeRetentionCriteria(row.retentionCriteria),
    verificationRules: normalizeVerificationRules(row.verificationRules),
    isDefault: false,
  };
}

export type ActivationEvent = {
  eventName: string;
  occurredAt: Date;
  sourceType: string;
  verificationStatus: string;
};

export function isVerifiedEvent(
  event: Pick<ActivationEvent, "sourceType" | "verificationStatus">,
  requireVerified: boolean,
): boolean {
  if (event.sourceType === "simulated" || event.verificationStatus === "simulated") {
    return false;
  }
  if (!requireVerified) return true;
  if (event.verificationStatus === "integration_verified") {
    return event.sourceType === "integration";
  }
  if (event.verificationStatus === "admin_verified") {
    return event.sourceType === "admin";
  }
  return false;
}

/**
 * Returns the earliest time at which every required event has happened
 * inside the blueprint's time window, or null when the participant is not
 * activated. When the first touch is unknown, the window is not applied.
 */
export function activationTimeForParticipant(input: {
  events: ActivationEvent[];
  blueprint: ActivationBlueprint;
  firstTouchAt: Date | null;
}): Date | null {
  const { events, blueprint, firstTouchAt } = input;
  if (blueprint.requiredEvents.length === 0) return null;
  const verified = events.filter((event) =>
    isVerifiedEvent(event, blueprint.verificationRules.requireVerified),
  );
  const windowStart = firstTouchAt ? firstTouchAt.getTime() : null;
  const windowEnd =
    windowStart !== null
      ? windowStart + blueprint.timeWindowDays * 86_400_000
      : null;

  let activationTime: number | null = null;
  for (const required of blueprint.requiredEvents) {
    const matching = verified
      .filter((event) => event.eventName === required)
      .map((event) => event.occurredAt.getTime())
      .filter((time) => {
        if (windowStart === null || windowEnd === null) return true;
        return time >= windowStart && time <= windowEnd;
      })
      .sort((a, b) => a - b);
    if (matching.length === 0) return null;
    activationTime = Math.max(activationTime ?? 0, matching[0]);
  }
  return activationTime === null ? null : new Date(activationTime);
}

/**
 * A participant is activated when every required event happened inside the
 * blueprint's time window, measured from their first touch. When the first
 * touch is unknown, the window is not applied.
 */
export function isActivatedParticipant(input: {
  events: ActivationEvent[];
  blueprint: ActivationBlueprint;
  firstTouchAt: Date | null;
}): boolean {
  return activationTimeForParticipant(input) !== null;
}

/**
 * Retention is checked against the blueprint's window and activity events.
 * A cohort whose window has not elapsed yet is marked incomplete instead of
 * being treated as inactive.
 */
export function isRetainedParticipant(input: {
  activationAt: Date;
  events: ActivationEvent[];
  blueprint: ActivationBlueprint;
  now?: Date;
}): { retained: boolean; incomplete: boolean } {
  const { activationAt, events, blueprint } = input;
  const now = input.now ?? new Date();
  const threshold =
    activationAt.getTime() +
    blueprint.retentionCriteria.windowDays * 86_400_000;
  if (threshold > now.getTime()) {
    return { retained: false, incomplete: true };
  }
  const activityEvents = new Set(blueprint.retentionCriteria.activityEvents);
  const retained = events.some((event) => {
    if (!activityEvents.has(event.eventName)) return false;
    if (
      !isVerifiedEvent(event, blueprint.verificationRules.requireVerified)
    ) {
      return false;
    }
    return event.occurredAt.getTime() >= threshold;
  });
  return { retained, incomplete: false };
}

export function isBuilder(input: {
  projectStatuses: string[];
  blueprint: ActivationBlueprint;
}): boolean {
  if (input.projectStatuses.length === 0) return false;
  if (input.blueprint.builderCriteria.projectStatus === "approved") {
    return input.projectStatuses.includes("approved");
  }
  return true;
}

export type ActivationPreviewMetrics = {
  acquiredDevelopers: number;
  activatedDevelopers: number;
  verifiedBuilders: number;
  retainedDevelopers: number;
  repeatApiUsers: number;
  activationRate: number | null;
  builderConversion: number | null;
  retentionRate: number | null;
  incompleteRetention: number;
  coverage: {
    telemetryConnected: boolean;
    registrations: boolean;
    attendance: boolean;
    projects: boolean;
  };
};

export function blueprintSummary(blueprint: ActivationBlueprint): string {
  const events = blueprint.requiredEvents.join(", ");
  const builder =
    blueprint.builderCriteria.projectStatus === "approved"
      ? "approved project"
      : "any project submission";
  return `${events} within ${blueprint.timeWindowDays} days · builder: ${builder} · retention: ${blueprint.retentionCriteria.windowDays} days`;
}
