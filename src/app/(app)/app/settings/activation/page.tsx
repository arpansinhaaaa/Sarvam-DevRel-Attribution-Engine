import Link from "next/link";
import ActivationDefinitionForm from "@/components/activation-definition-form";
import {
  Alert,
  EmptyState,
  NoOrganisationState,
  PageHeader,
  SectionCard,
  StatCard,
} from "@/components/ui";
import {
  getActivationEvidence,
  getActiveActivationDefinition,
  listActivationDefinitions,
} from "@/db/services/activation";
import {
  blueprintFromRow,
  blueprintSummary,
} from "@/lib/activation-blueprint";
import { formatDate, formatEventName } from "@/lib/format";
import { canConfigureScoring } from "@/lib/rbac";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";
import { CANONICAL_EVENT_NAMES } from "@/lib/telemetry";

export const dynamic = "force-dynamic";

export default async function ActivationSettingsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Activation Blueprint" />;
  }

  const [definitions, activeBlueprint, evidence] = await Promise.all([
    listActivationDefinitions(membership.organisationId),
    getActiveActivationDefinition(membership.organisationId),
    getActivationEvidence(membership.organisationId),
  ]);
  const canConfigure = canConfigureScoring(membership.role);

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Activation Blueprint"
        description={`${membership.organisationName} · Define what counts as activation, a builder and retention. Every dashboard metric uses the current blueprint.`}
        actions={
          <Link
            href="/app/settings"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Back to settings
          </Link>
        }
      />

      <SectionCard
        title="Current blueprint"
        description="The most recently saved blueprint powers Overview, Analytics, Leaderboards and the Campaign Quality Lab."
      >
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-heading text-lg font-semibold text-ink">
              {activeBlueprint.name}
            </h3>
            <span className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-xs font-medium text-ink-muted">
              {activeBlueprint.isDefault ? "Built-in default" : "Saved blueprint"}
            </span>
          </div>
          <p className="text-sm text-ink-muted">
            {blueprintSummary(activeBlueprint)}
          </p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-ink-muted">Required events</dt>
              <dd className="mt-0.5 text-ink">
                {activeBlueprint.requiredEvents.join(", ")}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Optional events</dt>
              <dd className="mt-0.5 text-ink">
                {activeBlueprint.supportingEvents.length > 0
                  ? activeBlueprint.supportingEvents.join(", ")
                  : "None"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Time window</dt>
              <dd className="mt-0.5 text-ink">
                {activeBlueprint.timeWindowDays} days
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Verification</dt>
              <dd className="mt-0.5 text-ink">
                {activeBlueprint.verificationRules.requireVerified
                  ? "Verified integration or admin events only"
                  : "Any non-simulated event"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Builder</dt>
              <dd className="mt-0.5 text-ink">
                {activeBlueprint.builderCriteria.projectStatus === "approved"
                  ? "Approved project submission"
                  : "Any project submission"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Retention</dt>
              <dd className="mt-0.5 text-ink">
                {activeBlueprint.retentionCriteria.windowDays} days ·{" "}
                {activeBlueprint.retentionCriteria.activityEvents.join(", ")}
              </dd>
            </div>
          </dl>
          {activeBlueprint.isDefault ? (
            <Alert tone="info">
              No blueprint has been saved yet, so the built-in default is in
              use. Create a blueprint below to change what counts as
              activation.
            </Alert>
          ) : null}
        </div>
      </SectionCard>

      <SectionCard
        title="Available evidence"
        description="What the workspace can measure today. Missing integrations or records are shown so you know which blueprint rules can be evaluated."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Verified telemetry"
            value={evidence.telemetryConnected ? "Connected" : "Not connected"}
          />
          <StatCard
            label="Registrations"
            value={evidence.hasRegistrations ? "Present" : "Missing"}
          />
          <StatCard
            label="Attendance records"
            value={evidence.hasAttendance ? "Present" : "Missing"}
          />
          <StatCard
            label="Project submissions"
            value={evidence.hasProjects ? "Present" : "Missing"}
          />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">Event evidence</h3>
            {evidence.eventCounts.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">
                No canonical events have been recorded yet.
              </p>
            ) : (
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Available evidence</caption>
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                      <th scope="col" className="py-2 pr-4 font-medium">
                        Event
                      </th>
                      <th scope="col" className="py-2 pr-4 text-right font-medium">
                        Total
                      </th>
                      <th scope="col" className="py-2 text-right font-medium">
                        Verified
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {evidence.eventCounts.map((row) => (
                      <tr key={row.eventName} className="border-b border-line">
                        <td className="py-2 pr-4 text-ink">{formatEventName(row.eventName)}</td>
                        <td className="py-2 pr-4 text-right tabular-nums text-ink">
                          {row.count}
                        </td>
                        <td className="py-2 text-right tabular-nums text-ink">
                          {row.verifiedCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">Integrations</h3>
            {evidence.integrations.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">
                No integrations are connected yet.
              </p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm">
                {evidence.integrations.map((integration) => (
                  <li
                    key={`${integration.provider}-${integration.name}`}
                    className="flex items-center justify-between gap-2 border-b border-line py-1.5"
                  >
                    <span className="text-ink">
                      {integration.name}{" "}
                      <span className="text-xs text-ink-muted">
                        ({integration.provider})
                      </span>
                    </span>
                    <span className="text-xs text-ink-muted">
                      {integration.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {evidence.missingIntegrations.length > 0 ? (
              <p className="mt-3 text-xs text-ink-muted">
                Missing integrations: {evidence.missingIntegrations.join(", ")}.
              </p>
            ) : null}
            {evidence.missingEvidence.length > 0 ? (
              <p className="mt-1 text-xs text-ink-muted">
                Missing evidence: {evidence.missingEvidence.join(", ")}.
              </p>
            ) : null}
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Create a blueprint"
        description="Only canonical event names are allowed. Preview the metrics before saving; every save is audit-logged."
      >
        <ActivationDefinitionForm
          organisationId={membership.organisationId}
          canConfigure={canConfigure}
          eventNames={CANONICAL_EVENT_NAMES}
        />
      </SectionCard>

      <SectionCard
        title="Saved blueprints"
        description="Each blueprint lists the required events, supporting events, time window, builder and retention rules."
      >
        {definitions.length === 0 ? (
          <EmptyState
            title="No saved blueprints yet"
            description="Create one above to describe what a successful activation looks like."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Saved blueprints</caption>
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Name
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Required events
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Builder
                  </th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">
                    Window
                  </th>
                  <th scope="col" className="py-2 pr-4 font-medium">
                    Created
                  </th>
                  <th scope="col" className="py-2 font-medium">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {definitions.map((definition) => {
                  const blueprint = blueprintFromRow(definition);
                  return (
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
                        {blueprint.builderCriteria.projectStatus === "approved"
                          ? "Approved project"
                          : "Any submission"}
                      </td>
                      <td className="py-2 pr-4 text-right tabular-nums text-ink">
                        {definition.timeWindowDays} days
                      </td>
                      <td className="py-2 pr-4 text-ink-muted">
                        {formatDate(definition.createdAt)}
                      </td>
                      <td className="py-2">
                        <Link
                          href={`/app/settings/activation/${definition.id}`}
                          className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-subtle"
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
