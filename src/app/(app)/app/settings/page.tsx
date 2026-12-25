import Link from "next/link";
import AiModelPicker from "@/components/ai-model-picker";
import RecalculateScoresButton from "@/components/recalculate-scores-button";
import ScoreConfigForm from "@/components/score-config-form";
import { PageHeader, SectionCard } from "@/components/ui";
import { listActivationDefinitions } from "@/db/services/activation";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import { getActiveScoreConfig } from "@/db/services/hub";
import { canConfigureAi, canConfigureScoring } from "@/lib/rbac";
import { getChatModels } from "@/lib/sarvam/models";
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

  const [scoreConfig, definitions, aiSettings] = await Promise.all([
    getActiveScoreConfig(membership.organisationId),
    listActivationDefinitions(membership.organisationId),
    getOrganisationAiSettings(membership.organisationId),
  ]);
  const canConfigure = canConfigureScoring(membership.role);
  const canConfigureModel = canConfigureAi(membership.role);
  const chatModels = getChatModels().map((model) => ({
    id: model.id,
    label: model.label,
    access: model.access,
    notes: model.notes,
  }));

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
        title="AI model"
        description="Choose the primary chat model and the fallback model. The event report review agent uses these models, and every AI answer shows which model answered."
      >
        <AiModelPicker
          organisationId={membership.organisationId}
          initialPrimary={aiSettings.primaryChatModel}
          initialFallback={aiSettings.fallbackChatModel}
          canConfigure={canConfigureModel}
          models={chatModels}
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
