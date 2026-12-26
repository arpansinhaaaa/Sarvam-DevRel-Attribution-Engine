import Link from "next/link";
import ActivationDefinitionForm from "@/components/activation-definition-form";
import {
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
} from "@/components/ui";
import { listActivationDefinitions } from "@/db/services/activation";
import { formatDate } from "@/lib/format";
import { canConfigureScoring } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export default async function ActivationSettingsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Activation definitions" />
    );
  }

  const definitions = await listActivationDefinitions(
    membership.organisationId,
  );
  const canConfigure = canConfigureScoring(membership.role);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Activation definitions"
        description={`${membership.organisationName} · Define which canonical events count as a verified activation and how long the window is.`}
        actions={
          <Link
            href="/app/settings"
            className="rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Back to settings
          </Link>
        }
      />

      <SectionCard
        title="Create a definition"
        description="Only canonical event names are allowed. Definitions are audit-logged."
      >
        <ActivationDefinitionForm
          organisationId={membership.organisationId}
          canConfigure={canConfigure}
          eventNames={CANONICAL_EVENT_NAMES}
        />
      </SectionCard>

      <SectionCard
        title="Your definitions"
        description="Each definition lists the required events, supporting events and time window."
      >
        {definitions.length === 0 ? (
          <EmptyState
            title="No activation definitions yet"
            description="Create one above to describe what a successful activation looks like."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">Name</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Required events</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Supporting events</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Window</th>
                  <th scope="col" className="py-2 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {definitions.map((definition) => (
                  <tr
                    key={definition.id}
                    className="border-b border-line align-top"
                  >
                    <td className="py-2 pr-4 font-medium text-ink">
                      {definition.name}
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">
                      {definition.requiredEvents.join(", ")}
                    </td>
                    <td className="py-2 pr-4 text-ink-muted">
                      {definition.supportingEvents.length > 0
                        ? definition.supportingEvents.join(", ")
                        : "-"}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-ink">
                      {definition.timeWindowDays} days
                    </td>
                    <td className="py-2 text-ink-muted">
                      {formatDate(definition.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
