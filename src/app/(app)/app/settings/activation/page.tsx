import Link from "next/link";
import ActivationDefinitionForm from "@/components/activation-definition-form";
import {
  EmptyState,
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
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">
          Activation definitions
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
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
            className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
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
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Required events</th>
                  <th className="py-2 pr-4 font-medium">Supporting events</th>
                  <th className="py-2 pr-4 text-right font-medium">Window</th>
                  <th className="py-2 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {definitions.map((definition) => (
                  <tr
                    key={definition.id}
                    className="border-b border-neutral-100 align-top"
                  >
                    <td className="py-2 pr-4 font-medium text-neutral-900">
                      {definition.name}
                    </td>
                    <td className="py-2 pr-4 text-neutral-600">
                      {definition.requiredEvents.join(", ")}
                    </td>
                    <td className="py-2 pr-4 text-neutral-600">
                      {definition.supportingEvents.length > 0
                        ? definition.supportingEvents.join(", ")
                        : "-"}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                      {definition.timeWindowDays} days
                    </td>
                    <td className="py-2 text-neutral-600">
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
