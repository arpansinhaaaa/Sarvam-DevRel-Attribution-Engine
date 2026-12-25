import CreateOrganisationForm from "@/components/create-organisation-form";
import { getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function AppOverviewPage() {
  const context = await getWorkspaceContextCached();
  if (!context) {
    return null;
  }

  const membership = context.memberships[0];

  if (!membership) {
    return (
      <div className="max-w-xl">
        <h1 className="text-2xl font-semibold text-neutral-900">Welcome</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Your account is ready. Create an organisation to start measuring
          your developer programmes.
        </p>
        <div className="mt-6">
          <CreateOrganisationForm />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Overview</h1>
        <p className="mt-1 text-sm text-neutral-600">
          {membership.organisationName} · signed in as{" "}
          {membership.role.replaceAll("_", " ")}
        </p>
      </div>
      <section className="rounded-lg border border-neutral-200 p-5">
        <h2 className="text-sm font-semibold text-neutral-900">
          Programme status
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-neutral-600">
          <li>
            Authentication, the organisation workspace and role guards are
            live and tested.
          </li>
          <li>
            The Ambassadors directory and invite flow are live. Events and
            campaigns modules are the next build units and will appear in
            the navigation as they are finished.
          </li>
          <li>
            Metrics appear once a database is connected and demo data is
            seeded. Until then this page shows no numbers by design: no
            invented data, ever.
          </li>
        </ul>
      </section>
    </div>
  );
}
