import Link from "next/link";
import OnboardingChecklist from "@/components/onboarding-checklist";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import { getWorkspaceOnboardingState } from "@/db/services/onboarding";
import { ONBOARDING_DISMISSED_COOKIE } from "@/lib/onboarding";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Onboarding" />;
  }
  const cookieStore = await cookies();
  const dismissed =
    cookieStore.get(ONBOARDING_DISMISSED_COOKIE)?.value === "1";
  const state = await getWorkspaceOnboardingState(membership.organisationId);

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        title="Onboarding"
        description={`${membership.organisationName} · A short checklist to get your workspace ready.`}
        actions={
          <Link
            href="/app"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Back to overview
          </Link>
        }
      />

      <OnboardingChecklist
        steps={state.steps}
        completed={state.completed}
        total={state.total}
        dismissed={dismissed}
      />

      <SectionCard
        title="What happens next"
        description="Each step unlocks more of the evidence pipeline."
      >
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
          <li>
            An integration brings developer activity into the canonical event
            pipeline with a source type and verification status.
          </li>
          <li>
            Campaigns and events give registrations and attendance something to
            attribute back to.
          </li>
          <li>
            Ambassadors can accept a secure invite, complete their profile and
            submit events with evidence.
          </li>
          <li>
            Teammates get role-scoped access, and every sensitive change is
            written to the audit log.
          </li>
        </ul>
      </SectionCard>
    </div>
  );
}
