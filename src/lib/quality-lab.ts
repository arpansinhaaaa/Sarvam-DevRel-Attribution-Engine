import {
  activationTimeForParticipant,
  isBuilder,
  isRetainedParticipant,
  isVerifiedEvent,
  type ActivationBlueprint,
  type ActivationEvent,
} from "@/lib/activation-blueprint";

export type OutcomeMetrics = {
  acquiredDevelopers: number;
  activatedDevelopers: number;
  repeatApiUsers: number;
  verifiedBuilders: number;
  retainedDevelopers: number;
  incompleteRetention: number;
  activationRate: number | null;
  builderConversion: number | null;
  retentionRate: number | null;
};

/**
 * Computes the outcome metrics used by the Campaign Quality Lab. Every
 * number comes from stored records and the supplied Activation Blueprint;
 * missing telemetry is never treated as zero performance.
 */
export function computeOutcomeMetrics(input: {
  blueprint: ActivationBlueprint;
  acquired: Set<string>;
  eventsByParticipant: Map<string, ActivationEvent[]>;
  firstTouchByParticipant: Map<string, Date>;
  projectStatusesByParticipant: Map<string, string[]>;
  now?: Date;
}): OutcomeMetrics {
  const {
    blueprint,
    acquired,
    eventsByParticipant,
    firstTouchByParticipant,
    projectStatusesByParticipant,
  } = input;
  const now = input.now ?? new Date();

  const activatedAt = new Map<string, Date>();
  for (const [participantId, events] of eventsByParticipant) {
    const activationAt = activationTimeForParticipant({
      events,
      blueprint,
      firstTouchAt: firstTouchByParticipant.get(participantId) ?? null,
    });
    if (activationAt) activatedAt.set(participantId, activationAt);
  }

  let verifiedBuilders = 0;
  for (const statuses of projectStatusesByParticipant.values()) {
    if (isBuilder({ projectStatuses: statuses, blueprint })) {
      verifiedBuilders += 1;
    }
  }

  let retainedDevelopers = 0;
  let incompleteRetention = 0;
  for (const [participantId, activationAt] of activatedAt) {
    const result = isRetainedParticipant({
      activationAt,
      events: eventsByParticipant.get(participantId) ?? [],
      blueprint,
      now,
    });
    if (result.incomplete) incompleteRetention += 1;
    else if (result.retained) retainedDevelopers += 1;
  }

  let repeatApiUsers = 0;
  for (const events of eventsByParticipant.values()) {
    const verified = events.filter((event) =>
      isVerifiedEvent(event, blueprint.verificationRules.requireVerified),
    );
    if (
      verified.some((event) => event.eventName === "repeated_api_usage") ||
      verified.filter((event) => event.eventName === "api_call_succeeded")
        .length >= 2
    ) {
      repeatApiUsers += 1;
    }
  }

  const activatedDevelopers = activatedAt.size;
  const retentionCohort = activatedDevelopers - incompleteRetention;
  return {
    acquiredDevelopers: acquired.size,
    activatedDevelopers,
    repeatApiUsers,
    verifiedBuilders,
    retainedDevelopers,
    incompleteRetention,
    activationRate:
      acquired.size > 0 ? activatedDevelopers / acquired.size : null,
    builderConversion:
      activatedDevelopers > 0 ? verifiedBuilders / activatedDevelopers : null,
    retentionRate:
      retentionCohort > 0 ? retainedDevelopers / retentionCohort : null,
  };
}

export function costPerActivatedDeveloper(input: {
  budgetAmount: number | null;
  activatedDevelopers: number;
}): number | null {
  if (input.budgetAmount === null || input.budgetAmount <= 0) return null;
  if (input.activatedDevelopers <= 0) return null;
  return input.budgetAmount / input.activatedDevelopers;
}

/**
 * Campaigns are comparable only when they use the same Activation Blueprint
 * and the workspace has verified telemetry to observe activations.
 */
export function isCampaignComparable(input: {
  campaignBlueprintId: string | null;
  activeBlueprintId: string | null;
  telemetryConnected: boolean;
}): boolean {
  const sameBlueprint =
    input.campaignBlueprintId === null ||
    input.campaignBlueprintId === input.activeBlueprintId;
  return sameBlueprint && input.telemetryConnected;
}
