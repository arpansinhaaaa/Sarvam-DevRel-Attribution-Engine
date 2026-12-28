"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, fieldClass, labelClass } from "@/components/ui";

export default function DeleteOrganisationForm({
  organisationId,
  organisationName,
}: {
  organisationId: string;
  organisationName: string;
}) {
  const router = useRouter();
  const [confirmName, setConfirmName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const matches =
    confirmName.trim().length > 0 &&
    confirmName.trim() === organisationName.trim();

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!matches || pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/organisations/${organisationId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmName }),
      });
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setPending(false);
        setError(body.error ?? "Could not delete the organisation.");
        return;
      }
      router.push("/app");
      router.refresh();
    } catch {
      setPending(false);
      setError(
        "Could not delete the organisation. Check your connection and try again.",
      );
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="text-sm text-ink-muted">
        This permanently deletes the organisation and all of its campaigns,
        events, developers, integrations, telemetry and audit logs. This cannot
        be undone.
      </p>
      <div>
        <label htmlFor="confirm-organisation" className={labelClass}>
          Type{" "}
          <span className="font-semibold text-ink">{organisationName}</span> to
          confirm
        </label>
        <input
          id="confirm-organisation"
          type="text"
          value={confirmName}
          onChange={(event) => setConfirmName(event.target.value)}
          autoComplete="off"
          className={fieldClass}
        />
      </div>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <button
        type="submit"
        disabled={!matches || pending}
        className="min-h-11 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
      >
        {pending ? "Deleting..." : "Delete organisation permanently"}
      </button>
    </form>
  );
}
