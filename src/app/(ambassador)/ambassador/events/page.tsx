import Link from "next/link";
import CreateEventForm from "@/components/create-event-form";
import {
  Alert,
  EmptyState,
  PageHeader,
  SectionCard,
  StatusBadge,
} from "@/components/ui";
import { listEvents } from "@/db/services/events";
import {
  listCampaignOptions,
  listCities,
  listColleges,
  listStates,
} from "@/db/services/geography";
import { eventTypeLabel } from "@/lib/events";
import { formatDate } from "@/lib/format";
import { ambassadorWorkspaceAccess } from "@/lib/rbac";
import { getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function AmbassadorEventsPage() {
  const context = await getWorkspaceContextCached();
  if (!context || !context.ambassador) return null;
  const ambassador = context.ambassador;

  if (!ambassadorWorkspaceAccess(ambassador.status)) {
    return (
      <Alert tone="warning">
        <h1 className="text-lg font-semibold">
          Your ambassador access is currently {ambassador.status}
        </h1>
        <p className="mt-2 text-sm">
          Contact your programme manager if you believe this is unexpected.
        </p>
      </Alert>
    );
  }

  const [rows, states, cities, colleges, campaigns] = await Promise.all([
    listEvents({
      organisationId: ambassador.organisationId,
      ambassadorId: ambassador.id,
    }),
    listStates(),
    listCities(),
    listColleges(),
    listCampaignOptions(ambassador.organisationId),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Your events"
        description="Create events, submit them for DevRel review, and file reports with evidence after the event. You can only see events you organise."
      />

      <CreateEventForm
        organisationId={ambassador.organisationId}
        mode="ambassador"
        states={states}
        cities={cities}
        colleges={colleges}
        campaigns={campaigns}
        ambassadors={[]}
      />

      <SectionCard title="Events you organise">
        {rows.length === 0 ? (
          <EmptyState
            title="No events yet"
            description="Create your first event above. It starts as a draft until you submit it for review."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Events you organise</caption>
              <thead>
                <tr className="border-b border-border text-xs tracking-wide text-ink-muted uppercase">
                  <th scope="col" className="py-2 pr-4 font-medium">Event</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Type</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Starts</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Location</th>
                  <th scope="col" className="py-2 pr-4 text-right font-medium">Regs</th>
                  <th scope="col" className="py-2 text-right font-medium">Attended</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => {
                  const location = [row.cityName, row.stateName]
                    .filter(Boolean)
                    .join(", ");
                  return (
                    <tr key={row.id} className="align-top">
                      <td className="py-3 pr-4 font-medium text-ink">
                        <Link
                          href={`/ambassador/events/${row.id}`}
                          className="underline decoration-border underline-offset-2 hover:decoration-brand"
                        >
                          {row.name}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-ink-muted">
                        {eventTypeLabel(row.eventType)}
                      </td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="py-3 pr-4 text-ink-muted">
                        {formatDate(row.startsAt)}
                      </td>
                      <td className="py-3 pr-4 text-ink-muted">
                        {location || "Not specified"}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums text-ink">
                        {row.registrations}
                      </td>
                      <td className="py-3 text-right tabular-nums text-ink">
                        {row.attendance}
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
