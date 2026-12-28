import Link from "next/link";
import { cookies } from "next/headers";
import AiModelPicker from "@/components/ai-model-picker";
import BrandingForm from "@/components/branding-form";
import DeleteOrganisationForm from "@/components/delete-organisation-form";
import ExportDataButton from "@/components/export-data-button";
import RecalculateScoresButton from "@/components/recalculate-scores-button";
import RetentionPanel from "@/components/retention-panel";
import ScoreConfigForm from "@/components/score-config-form";
import StartTourButton from "@/components/start-tour-button";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import { listActivationDefinitions } from "@/db/services/activation";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import { getActiveScoreConfig } from "@/db/services/hub";
import { getRetentionPolicy } from "@/db/services/retention";
import {
  canConfigureAi,
  canConfigureScoring,
  canDeleteData,
  canDeleteOrganisation,
  canExportData,
  canManageProgramme,
  canManageScheduledExports,
  canViewAuditLogs,
  canViewObservability,
  canViewTeam,
} from "@/lib/rbac";
import { getChatModels } from "@/lib/sarvam/models";
import {
  getUiStrings,
  resolveUiLocale,
  UI_LANGUAGE_COOKIE,
} from "@/lib/i18n/dictionary";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Settings" />
    );
  }

  const [scoreConfig, definitions, aiSettings] = await Promise.all([
    getActiveScoreConfig(membership.organisationId),
    listActivationDefinitions(membership.organisationId),
    getOrganisationAiSettings(membership.organisationId),
  ]);
  const canConfigure = canConfigureScoring(membership.role);
  const canConfigureModel = canConfigureAi(membership.role);
  const canExport = canExportData(membership.role);
  const canRunRetention = canDeleteData(membership.role);
  const canDeleteOrg = canDeleteOrganisation(membership.role);
  const canViewAudit = canViewAuditLogs(membership.role);
  const canViewTeamMembers = canViewTeam(membership.role);
  const canManageExports = canManageScheduledExports(membership.role);
  const canViewObservabilityDashboard = canViewObservability(membership.role);
  const cookieStore = await cookies();
  const locale = resolveUiLocale(cookieStore.get(UI_LANGUAGE_COOKIE)?.value);
  const uiStrings = getUiStrings(locale);
  const retentionPolicy = getRetentionPolicy();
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
          <span className="flex flex-wrap items-center gap-2">
            {canViewObservabilityDashboard ? (
              <Link
                href="/app/settings/observability"
                className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                {uiStrings.observability}
              </Link>
            ) : null}
            {canManageExports ? (
              <Link
                href="/app/settings/exports"
                className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                {uiStrings.exports}
              </Link>
            ) : null}
            {canViewTeamMembers ? (
              <Link
                href="/app/settings/team"
                className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                {uiStrings.team}
              </Link>
            ) : null}
            <Link
              href="/app/settings/activation"
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
            >
              {uiStrings.activationDefinitions} ({definitions.length})
            </Link>
            {canViewAudit ? (
              <Link
                href="/app/settings/audit"
                className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
              >
                {uiStrings.auditLog}
              </Link>
            ) : null}
          </span>
        }
      />

      <SectionCard
        title="Organisation branding"
        description="Upload a company logo and choose an accent colour. The logo appears in the workspace sidebar and the accent colour themes buttons, links and focus rings."
      >
        <BrandingForm
          organisationId={membership.organisationId}
          initialLogoDataUrl={membership.logoDataUrl}
          initialAccentColor={membership.accentColor}
          canConfigure={canManageProgramme(membership.role)}
        />
      </SectionCard>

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

      <SectionCard
        title="Data export"
        description="Download a JSON copy of this organisation's data. Integration secrets, encrypted configuration and encrypted email fields are excluded."
      >
        {canExport ? (
          <ExportDataButton organisationId={membership.organisationId} />
        ) : (
          <p className="text-sm text-ink-muted">
            Your role cannot export organisation data.
          </p>
        )}
      </SectionCard>

      <SectionCard
        title="Data retention"
        description="Retention windows are configured with environment variables. Running retention is manual and writes an audit record."
      >
        <RetentionPanel
          organisationId={membership.organisationId}
          policy={retentionPolicy}
          canRun={canRunRetention}
        />
      </SectionCard>

      <SectionCard
        title="Product tour"
        description="Replay the guided tour of the workspace. The tour covers the overview, campaigns, integrations, Copilot and reports."
      >
        <StartTourButton />
      </SectionCard>

      {canDeleteOrg ? (
        <SectionCard
          title="Danger zone"
          description="Deleting the organisation removes every organisation-scoped record. Only the owner can do this."
        >
          <DeleteOrganisationForm
            organisationId={membership.organisationId}
            organisationName={membership.organisationName}
          />
        </SectionCard>
      ) : null}
    </div>
  );
}
