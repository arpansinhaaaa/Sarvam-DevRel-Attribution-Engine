"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import CopyButton from "@/components/copy-button";

export default function IntegrationActions({
  integrationId,
  organisationId,
  status,
  allowedEventNames,
}: {
  integrationId: string;
  organisationId: string;
  status: string;
  allowedEventNames: string[];
}) {
  const router = useRouter();
  const [eventName, setEventName] = useState(
    allowedEventNames.includes("api_call_succeeded")
      ? "api_call_succeeded"
      : (allowedEventNames[0] ?? "api_call_succeeded"),
  );
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const actionRef = useRef(false);

  async function sendTest() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending("test");
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/integrations/${integrationId}/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, eventName }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not send the test event.");
        return;
      }
      const body = (await response.json()) as { eventId: string };
      setMessage(`Test event ingested: ${body.eventId}`);
      router.refresh();
    } catch {
      setError(
        "Could not send the test event. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  async function rotateSecret() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending("rotate");
    setError(null);
    setMessage(null);
    setNewSecret(null);
    try {
      const response = await fetch(`/api/integrations/${integrationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, action: "rotate_secret" }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not rotate the secret.");
        return;
      }
      const body = (await response.json()) as { secret: string };
      setNewSecret(body.secret);
    } catch {
      setError(
        "Could not rotate the secret. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  async function revoke() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending("revoke");
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/integrations/${integrationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, action: "revoke" }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not revoke the integration.");
        return;
      }
      router.refresh();
    } catch {
      setError(
        "Could not revoke the integration. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  if (status !== "active") {
    return (
      <p className="text-sm text-ink-muted">
        This integration is {status}. Create a new integration to resume
        receiving events.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label
            htmlFor="test-event-name"
            className="block text-xs font-medium text-ink"
          >
            Test event
          </label>
          <select
            id="test-event-name"
            value={eventName}
            onChange={(event) => setEventName(event.target.value)}
            className="mt-1 rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand"
          >
            {allowedEventNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          disabled={pending !== null}
          onClick={sendTest}
          className="rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand disabled:opacity-60"
        >
          {pending === "test" ? "Sending..." : "Send test event"}
        </button>
        <button
          type="button"
          disabled={pending !== null}
          onClick={rotateSecret}
          className="rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-page disabled:opacity-60"
        >
          {pending === "rotate" ? "Rotating..." : "Rotate secret"}
        </button>
        <button
          type="button"
          disabled={pending !== null}
          onClick={revoke}
          className="rounded-md border border-error/30 px-3 py-1.5 text-sm font-medium text-error hover:bg-error-bg disabled:opacity-60"
        >
          {pending === "revoke" ? "Revoking..." : "Revoke integration"}
        </button>
      </div>
      {newSecret ? (
        <div className="rounded-md border border-warning/25 bg-warning-bg p-3">
          <p className="text-sm font-medium text-warning">
            New secret generated. Copy it now; it is shown only once.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="break-all rounded bg-surface px-2 py-1 text-xs text-warning">
              {newSecret}
            </code>
            <CopyButton value={newSecret} label="Copy key" />
          </div>
        </div>
      ) : null}
      {message ? (
        <p className="rounded-md bg-success-bg px-3 py-2 text-sm text-success">
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="rounded-md bg-error-bg px-3 py-2 text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
