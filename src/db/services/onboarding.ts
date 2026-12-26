import { count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  ambassadors,
  campaigns,
  events,
  integrations,
  organisationMembers,
} from "@/db/schema";
import {
  buildOnboardingSteps,
  type OnboardingCounts,
  type OnboardingStep,
} from "@/lib/onboarding";

export type WorkspaceOnboardingState = {
  steps: OnboardingStep[];
  completed: number;
  total: number;
  allComplete: boolean;
};

/** Counts the records that drive the workspace onboarding checklist. */
export async function getWorkspaceOnboardingState(
  organisationId: string,
): Promise<WorkspaceOnboardingState> {
  const db = getDb();
  const [
    integrationRows,
    campaignRows,
    eventRows,
    ambassadorRows,
    memberRows,
  ] = await Promise.all([
    db
      .select({ total: count() })
      .from(integrations)
      .where(eq(integrations.organisationId, organisationId)),
    db
      .select({ total: count() })
      .from(campaigns)
      .where(eq(campaigns.organisationId, organisationId)),
    db
      .select({ total: count() })
      .from(events)
      .where(eq(events.organisationId, organisationId)),
    db
      .select({ total: count() })
      .from(ambassadors)
      .where(eq(ambassadors.organisationId, organisationId)),
    db
      .select({ total: count() })
      .from(organisationMembers)
      .where(eq(organisationMembers.organisationId, organisationId)),
  ]);
  const counts: OnboardingCounts = {
    integrations: Number(integrationRows[0]?.total ?? 0),
    campaigns: Number(campaignRows[0]?.total ?? 0),
    events: Number(eventRows[0]?.total ?? 0),
    ambassadors: Number(ambassadorRows[0]?.total ?? 0),
    members: Number(memberRows[0]?.total ?? 0),
  };
  const steps = buildOnboardingSteps(counts);
  const completed = steps.filter((step) => step.complete).length;
  return {
    steps,
    completed,
    total: steps.length,
    allComplete: completed === steps.length,
  };
}
