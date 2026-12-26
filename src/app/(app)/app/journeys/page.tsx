import Link from "next/link";
import {
  Alert,
  EmptyState,
  NoOrganisationState,
  PageHeader,
  ProvenanceBadge,
  SectionCard,
  StatCard,
} from "@/components/ui";
import { listParticipants } from "@/db/services/events";
import {
  getDeveloperJourney,
  JourneyNotFoundError,
  type DeveloperJourney,
} from "@/db/services/journey";
import { formatDateTime, formatNumber } from "@/lib/format";
import type { JourneyStepCategory } from "@/lib/journey";
import { firstSearchParam, trimmedSearchParam } from "@/lib/search-params";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const CATEGORY_TONES: Record<JourneyStepCategory, string> = {
  discovery: "border-purple-200 bg-purple-50 text-purple-700",
  registration: "border-blue-200 bg-blue-50 text-blue-700",
  account: "border-cyan-200 bg-cyan-50 text-cyan-700",
  api: "border-green-200 bg-green-50 text-green-700",
  usage: "border-emerald-200 bg-emerald-50 text-emerald-700",
  github: "border-neutral-200 bg-neutral-100 text-neutral-700",
  project: "border-amber-200 bg-amber-50 text-amber-700",
  verification: "border-green-200 bg-green-50 text-green-700",
  attendance: "border-indigo-200 bg-indigo-50 text-indigo-700",
  retention: "border-orange-200 bg-orange-50 text-orange-700",
};

function JourneyView({ journey }: { journey: DeveloperJourney }) {
  const { participant, steps, summary, attribution } = journey;
  return (
    <div className="space-y-8">
      <PageHeader
        title={`Journey: ${participant.displayName}`}
        description="Chronological replay of stored events, registrations, attendance, GitHub activity and project outcomes. Every step shows provenance and verification status."
        actions={
          <span className="flex flex-wrap items-center gap-2">
            <Link
              href={`/app/developers/${participant.id}`}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
            >
              Profile
            </Link>
            <Link
              href={`/app/projects?participantId=${participant.id}`}
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
            >
              Projects
            </Link>
            <Link
              href="/app/journeys"
              className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
            >
              All developers
            </Link>
          </span>
        }
      />

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Steps" value={formatNumber(summary.totalSteps)} />
        <StatCard
          label="First seen"
          value={formatDateTime(summary.firstSeenAt)}
        />
        <StatCard
          label="Last seen"
          value={formatDateTime(summary.lastSeenAt)}
        />
        <StatCard
          label="Verified API activations"
          value={formatNumber(summary.verifiedApiActivations)}
        />
        <StatCard
          label="Project submissions"
          value={formatNumber(summary.projectSubmissions)}
        />
        <StatCard
          label="Verified projects"
          value={formatNumber(summary.verifiedProjects)}
        />
      </section>

      {summary.simulatedSteps > 0 ? (
        <Alert tone="warning">
          {summary.simulatedSteps} step(s) in this journey are simulated demo
          data. They are labelled and excluded from production reports.
        </Alert>
      ) : null}

      {attribution.length > 0 ? (
        <SectionCard
          title="Attribution"
          description="Stored attribution records for this developer. First-touch and last-touch are shown separately."
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                  <th className="py-2 pr-4 font-medium">Model</th>
                  <th className="py-2 pr-4 font-medium">Campaign</th>
                  <th className="py-2 pr-4 font-medium">Source</th>
                  <th className="py-2 pr-4 font-medium">Conversion</th>
                  <th className="py-2 font-medium">Calculated</th>
                </tr>
              </thead>
              <tbody>
                {attribution.map((row) => (
                  <tr key={row.id} className="border-b border-neutral-100">
                    <td className="py-2 pr-4 text-neutral-900">
                      {row.model.replaceAll("_", " ")}
                    </td>
                    <td className="py-2 pr-4 text-neutral-700">
                      {row.campaignName ?? "Unattributed"}
                    </td>
                    <td className="py-2 pr-4 text-neutral-700">
                      {row.sourceLabel ?? "Unknown source"}
                    </td>
                    <td className="py-2 pr-4 text-neutral-700">
                      {row.conversionEventName
                        ? row.conversionEventName.replaceAll("_", " ")
                        : "n/a"}
                    </td>
                    <td className="py-2 text-neutral-600">
                      {formatDateTime(row.calculatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      ) : null}

      <SectionCard
        title="Timeline"
        description="Oldest first. Each step shows where it came from and how it was verified."
      >
        {steps.length === 0 ? (
          <EmptyState
            title="No journey events yet"
            description="Once this developer registers, uses the API, links GitHub or submits a project, their journey appears here."
          />
        ) : (
          <ol className="relative space-y-5 border-l border-neutral-200 pl-5">
            {steps.map((step) => (
              <li key={step.id} className="relative">
                <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-neutral-400" />
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-block rounded-full border px-2 py-0.5 text-xs ${CATEGORY_TONES[step.category]}`}
                  >
                    {step.category}
                  </span>
                  <p className="text-sm font-semibold text-neutral-900">
                    {step.title}
                  </p>
                  <span className="text-xs text-neutral-500">
                    {formatDateTime(step.occurredAt)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-neutral-700">
                  {step.description}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <ProvenanceBadge
                    label={step.provenance.label}
                    tone={
                      step.provenance.verificationStatus ===
                        "integration_verified" ||
                      step.provenance.verificationStatus === "admin_verified"
                        ? "green"
                        : step.provenance.verificationStatus === "simulated"
                          ? "amber"
                          : "neutral"
                    }
                  />
                  <span className="text-xs text-neutral-500">
                    source: {step.provenance.sourceType.replaceAll("_", " ")}
                  </span>
                  {step.simulated ? (
                    <ProvenanceBadge label="Simulated" tone="amber" />
                  ) : null}
                </div>
                <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-600">
                  {step.evidence.campaignName ? (
                    <div>
                      <dt className="inline font-medium">Campaign: </dt>
                      <dd className="inline">{step.evidence.campaignName}</dd>
                    </div>
                  ) : null}
                  {step.evidence.sourceLabel ? (
                    <div>
                      <dt className="inline font-medium">Source: </dt>
                      <dd className="inline">{step.evidence.sourceLabel}</dd>
                    </div>
                  ) : null}
                  {step.evidence.eventName ? (
                    <div>
                      <dt className="inline font-medium">Event: </dt>
                      <dd className="inline">
                        {step.evidence.eventName.replaceAll("_", " ")}
                      </dd>
                    </div>
                  ) : null}
                  {step.evidence.integrationName ? (
                    <div>
                      <dt className="inline font-medium">Integration: </dt>
                      <dd className="inline">
                        {step.evidence.integrationName}
                      </dd>
                    </div>
                  ) : null}
                  {step.evidence.link ? (
                    <div>
                      <dt className="inline font-medium">Link: </dt>
                      <dd className="inline">
                        <a
                          href={step.evidence.link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                        >
                          Open
                        </a>
                      </dd>
                    </div>
                  ) : null}
                  {Object.entries(step.evidence.metadata).map(([key, value]) =>
                    value === null || value === "" ? null : (
                      <div key={key}>
                        <dt className="inline font-medium">
                          {key.replaceAll("_", " ")}:{" "}
                        </dt>
                        <dd className="inline">{String(value)}</dd>
                      </div>
                    ),
                  )}
                </dl>
              </li>
            ))}
          </ol>
        )}
      </SectionCard>
    </div>
  );
}

export default async function JourneysPage({
  searchParams,
}: {
  searchParams: Promise<{
    participantId?: string | string[];
    q?: string | string[];
  }>;
}) {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="Journeys" />
    );
  }

  const params = await searchParams;
  const participantId = trimmedSearchParam(params.participantId);
  const rawQuery = firstSearchParam(params.q) ?? "";
  const query = rawQuery.trim().toLowerCase();

  if (participantId) {
    try {
      const journey = await getDeveloperJourney({
        organisationId: membership.organisationId,
        participantId,
      });
      return <JourneyView journey={journey} />;
    } catch (error) {
      if (!(error instanceof JourneyNotFoundError)) throw error;
    }
  }

  const allParticipants = await listParticipants(membership.organisationId);
  const filtered = query
    ? allParticipants.filter((participant) =>
        (participant.displayName ?? "").toLowerCase().includes(query),
      )
    : allParticipants;

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="Developer Journey Replay"
        description={`${membership.organisationName} · Pick a developer to replay their journey from campaign discovery to retention. Every step shows provenance and verification status.`}
      />

      <SectionCard
        title="Choose a developer"
        description="Search by name, then open a journey."
      >
        <form method="get" className="flex flex-wrap items-end gap-2">
          <div className="min-w-56 flex-1">
            <label
              htmlFor="journey-search"
              className="block text-xs font-medium text-neutral-700"
            >
              Developer name
            </label>
            <input
              id="journey-search"
              name="q"
              defaultValue={rawQuery}
              placeholder="Search developers..."
              className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
          >
            Search
          </button>
        </form>

        <div className="mt-4">
          {filtered.length === 0 ? (
            <EmptyState
              title="No developers found"
              description="Add participants through event registrations, imports or the simulator."
            />
          ) : (
            <ul className="divide-y divide-neutral-100">
              {filtered.slice(0, 100).map((participant) => (
                <li
                  key={participant.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2"
                >
                  <div>
                    <p className="text-sm font-medium text-neutral-900">
                      {participant.displayName ?? "Unnamed developer"}
                    </p>
                    <p className="text-xs text-neutral-500">
                      Added {formatDateTime(participant.createdAt)}
                    </p>
                  </div>
                  <span className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/app/developers/${participant.id}`}
                      className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      Profile
                    </Link>
                    <Link
                      href={`/app/journeys?participantId=${participant.id}`}
                      className="rounded-lg border border-neutral-300 px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      View journey
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {filtered.length > 100 ? (
            <p className="mt-2 text-xs text-neutral-500">
              Showing the first 100 developers. Search by name to narrow the
              list.
            </p>
          ) : null}
        </div>
      </SectionCard>
    </div>
  );
}
