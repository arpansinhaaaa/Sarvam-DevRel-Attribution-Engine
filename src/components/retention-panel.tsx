"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, buttonSecondary } from "@/components/ui";
import type { RetentionPolicy } from "@/db/services/retention";

export default function RetentionPanel({
  organisationId,
  policy,
  canRun,
}: {
  organisationId: string;
  policy: RetentionPolicy;
  canRun: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  async function handleRun() {
    if (pending || !canRun) return;
    setPending(true);
    setError(null);
    setResult(null);
    try {
      const response = await fetch(
        `/api/organisations/${organisationId}/retention`,
        { method: "POST" },
      );
      const body = (await response.json().catch(() => ({}))) as {
        error?: string;
        deleted?: {
          canonicalEvents: number;
          visitors: number;
          auditLogs: number;
          importBatches: number;
        };
      };
      if (!response.ok) {
        setPending(false);
        setError(body.error ?? "Could not run the retention policy.");
        return;
      }
      const deleted = body.deleted;
      setResult(
        deleted
          ? `Removed ${deleted.canonicalEvents} events, ${deleted.visitors} visitors, ${deleted.auditLogs} audit logs and ${deleted.importBatches} import batches.`
          : "Retention policy applied.",
      );
      setPending(false);
      router.refresh();
    } catch {
      setPending(false);
      setError(
        "Could not run the retention policy. Check your connection and try again.",
      );
    }
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-1 text-sm text-ink-muted">
        <li>
          Raw canonical events older than {policy.eventDays} days are deleted.
        </li>
        <li>
          Visitors not seen for {policy.visitorDays} days are deleted.
        </li>
        <li>Audit logs older than {policy.auditDays} days are deleted.</li>
        <li>
          Import batches older than {policy.importDays} days are deleted.
        </li>
      </ul>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {result ? <Alert tone="success">{result}</Alert> : null}
      {canRun ? (
        <button
          type="button"
          onClick={handleRun}
          disabled={pending}
          className={buttonSecondary}
        >
          {pending ? "Running retention..." : "Run retention now"}
        </button>
      ) : (
        <p className="text-xs text-ink-muted">
          Only owners and admins can run retention.
        </p>
      )}
    </div>
  );
}
