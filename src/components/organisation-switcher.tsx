"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function OrganisationSwitcher({
  memberships,
  activeOrganisationId,
}: {
  memberships: Array<{
    organisationId: string;
    organisationName: string;
    role: string;
  }>;
  activeOrganisationId: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (memberships.length === 0) return null;

  if (memberships.length === 1) {
    return (
      <p className="truncate rounded-md bg-neutral-100 px-2 py-1.5 text-sm font-medium text-neutral-900">
        {memberships[0].organisationName}
      </p>
    );
  }

  async function handleChange(organisationId: string) {
    setPending(true);
    setError(null);
    const response = await fetch("/api/organisations/active", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ organisationId }),
    });
    setPending(false);
    if (!response.ok) {
      const body = (await response
        .json()
        .catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Could not switch organisation.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="space-y-1">
      <label
        htmlFor="organisation-switcher"
        className="block text-[11px] font-medium uppercase tracking-wide text-neutral-500"
      >
        Organisation
      </label>
      <select
        id="organisation-switcher"
        value={activeOrganisationId}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value)}
        className="w-full rounded-md border border-neutral-300 bg-white px-2 py-1.5 text-sm text-neutral-900 outline-none focus:border-neutral-900 disabled:opacity-60"
      >
        {memberships.map((membership) => (
          <option
            key={membership.organisationId}
            value={membership.organisationId}
          >
            {membership.organisationName}
          </option>
        ))}
      </select>
      {error ? <p className="text-xs text-red-700">{error}</p> : null}
    </div>
  );
}
