import Link from "next/link";
import RecalculateScoresButton from "@/components/recalculate-scores-button";
import ScoreConfigForm from "@/components/score-config-form";
import { PageHeader, SectionCard } from "@/components/ui";
import { listActivationDefinitions } from "@/db/services/activation";
import { getActiveScoreConfig } from "@/db/services/hub";
import { canConfigureScoring } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">Settings</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
    );
  }

  const [scoreConfig, definitions] = await Promise.all([
    getActiveScoreConfig(membership.organisationId),
    listActivationDefinitions(membership.organisationId),
  ]);
  const canConfigure = canConfigureScoring(membership.role);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Settings"
        description={`${membership.organisationName} · Configure how the potential score is calculated and which events count as activation.`}
        actions={
          <Link
            href="/app/settings/activation"
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
          >
            Activation definitions ({definitions.length})
          </Link>
        }
      />

      <SectionCard
        title="Potential score weights"
        description="Weights are normalised to 100. Missing evidence is excluded from the weighted average and shown as insufficient data, never as zero performance."
      >
        <ScoreConfigForm
          organisationId={membership.organisationId}
          initialName={scoreConfig.name}
          initialWeights={scoreConfig.weights}
          canConfigure={canConfigure}
        />
      </SectionCard>

      <SectionCard
        title="Score snapshots"
        description="Store a dated snapshot of every ambassador's score so changes over time can be compared."
      >
        <RecalculateScoresButton
          organisationId={membership.organisationId}
          canConfigure={canConfigure}
        />
      </SectionCard>
    </div>
  );
}
