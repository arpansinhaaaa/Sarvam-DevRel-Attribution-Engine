import Link from "next/link";
import { notFound } from "next/navigation";
import ActivationDefinitionForm from "@/components/activation-definition-form";
import {
  NoOrganisationState,
  PageHeader,
  SectionCard,
} from "@/components/ui";
import { getActivationDefinitionById } from "@/db/services/activation";
import { canConfigureScoring } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";
import { isUuid } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function EditActivationBlueprintPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Activation Blueprint" />;
  }

  const blueprint = await getActivationDefinitionById({
    organisationId: membership.organisationId,
    definitionId: id,
  });
  if (!blueprint) notFound();

  const canConfigure = canConfigureScoring(membership.role);

  return (
    <div className="max-w-3xl space-y-8">
      <PageHeader
        title="Edit blueprint"
        description={`${membership.organisationName} · Update what counts as activation, a builder and retention. Saving makes this the current blueprint.`}
        actions={
          <Link
            href="/app/settings/activation"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Back to Activation Blueprint
          </Link>
        }
      />
      <SectionCard
        title={blueprint.name}
        description="Preview the metrics before saving. Every save is audit-logged."
      >
        <ActivationDefinitionForm
          organisationId={membership.organisationId}
          canConfigure={canConfigure}
          eventNames={CANONICAL_EVENT_NAMES}
          mode="edit"
          definitionId={blueprint.id ?? id}
          initial={{
            name: blueprint.name,
            requiredEvents: blueprint.requiredEvents,
            supportingEvents: blueprint.supportingEvents,
            timeWindowDays: blueprint.timeWindowDays,
            builderCriteria: blueprint.builderCriteria,
            retentionCriteria: blueprint.retentionCriteria,
            verificationRules: blueprint.verificationRules,
          }}
        />
      </SectionCard>
    </div>
  );
}
