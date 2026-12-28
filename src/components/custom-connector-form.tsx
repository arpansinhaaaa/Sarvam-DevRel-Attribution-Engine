"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import CopyButton from "@/components/copy-button";
import {
  Alert,
  Badge,
  Icon,
  SectionCard,
  buttonGhost,
  buttonPrimary,
  buttonSecondary,
  fieldClass,
  labelClass,
  type BadgeState,
  selectClass,
} from "@/components/ui";
import type {
  ConnectorEventMapping,
  SanitisedCustomConnectorConfig,
} from "@/lib/connectors/adapter";
import {
  CONNECTOR_TEMPLATES,
  getConnectorTemplate,
  templateEventMappings,
} from "@/lib/connectors/templates";

type Health = "healthy" | "waiting" | "inactive" | "revoked" | "errors";

const HEALTH: Record<Health, { state: BadgeState; label: string }> = {
  healthy: { state: "success", label: "Healthy" },
  waiting: { state: "warning", label: "Waiting for first event" },
  inactive: { state: "neutral", label: "Inactive" },
  revoked: { state: "error", label: "Revoked" },
  errors: { state: "error", label: "Recent delivery errors" },
};

const removeButtonClass =
  "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-control px-3 text-sm font-semibold text-error hover:bg-error-bg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60";

export default function CustomConnectorForm({
  integrationId,
  organisationId,
  endpoint,
  health,
  initialConfiguration,
  defaultMappings,
  canonicalEventNames,
}: {
  integrationId: string;
  organisationId: string;
  endpoint: string;
  health: Health;
  initialConfiguration: SanitisedCustomConnectorConfig;
  defaultMappings: ConnectorEventMapping[];
  canonicalEventNames: readonly string[];
}) {
  const router = useRouter();
  const [authType, setAuthType] = useState<"signature" | "bearer">(
    initialConfiguration.auth.type,
  );
  const [token, setToken] = useState("");
  const [mappings, setMappings] = useState<ConnectorEventMapping[]>(
    initialConfiguration.eventMappings.length > 0
      ? initialConfiguration.eventMappings
      : defaultMappings,
  );
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [templateId, setTemplateId] = useState("");
  const actionRef = useRef(false);

  const selectedTemplate = templateId
    ? getConnectorTemplate(templateId)
    : undefined;

  function applyTemplate(id: string) {
    setTemplateId(id);
    const template = getConnectorTemplate(id);
    if (!template) return;
    setAuthType(template.authType);
    setMappings(templateEventMappings(template));
    setMessage(
      `Loaded the ${template.name} starter template. Review the mapping, then save and send a test event.`,
    );
  }

  function updateMapping(index: number, patch: Partial<ConnectorEventMapping>) {
    setMappings((current) =>
      current.map((mapping, i) =>
        i === index ? { ...mapping, ...patch } : mapping,
      ),
    );
  }

  function addMapping() {
    setMappings((current) => [
      ...current,
      {
        externalEventName: "",
        canonicalEventName:
          (canonicalEventNames[0] as ConnectorEventMapping["canonicalEventName"]) ??
          "api_key_created",
      },
    ]);
  }

  function removeMapping(index: number) {
    setMappings((current) => current.filter((_, i) => i !== index));
  }

  function resetDefaults() {
    setMappings(defaultMappings.map((mapping) => ({ ...mapping })));
  }

  async function saveConfiguration() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending("save");
    setError(null);
    setMessage(null);
    try {
      const cleaned = mappings
        .map((mapping) => ({
          externalEventName: mapping.externalEventName.trim(),
          canonicalEventName: mapping.canonicalEventName,
        }))
        .filter((mapping) => mapping.externalEventName.length > 0);
      const response = await fetch(`/api/integrations/${integrationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          action: "update_configuration",
          configuration: {
            auth: {
              type: authType,
              ...(authType === "bearer" && token.trim()
                ? { token: token.trim() }
                : {}),
            },
            eventMappings: cleaned,
          },
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not save the connector configuration.");
        return;
      }
      setToken("");
      setMessage("Connector configuration saved.");
      router.refresh();
    } catch {
      setError(
        "Could not save the connector configuration. Check your connection and try again.",
      );
    } finally {
      actionRef.current = false;
      setPending(null);
    }
  }

  async function sendTest() {
    if (actionRef.current) return;
    actionRef.current = true;
    setPending("test");
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(
        `/api/integrations/${integrationId}/test-custom`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ organisationId }),
        },
      );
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

  const healthInfo = HEALTH[health];

  return (
    <SectionCard
      title="Custom connector configuration"
      description="Choose how the connector authenticates and map your external event names to BuildTrail canonical events."
      actions={<Badge state={healthInfo.state}>{healthInfo.label}</Badge>}
    >
      <div className="space-y-5">
        <div>
          <p className="text-sm font-semibold text-ink">Custom endpoint</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-control border border-border bg-page px-3 py-2 text-xs text-ink">
              {endpoint}
            </code>
            <CopyButton value={endpoint} label="Copy endpoint" />
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            Send a JSON object with{" "}
            <code className="rounded bg-page px-1 py-0.5 text-xs">event</code>,{" "}
            <code className="rounded bg-page px-1 py-0.5 text-xs">event_id</code>,{" "}
            <code className="rounded bg-page px-1 py-0.5 text-xs">
              occurred_at
            </code>{" "}
            and optional{" "}
            <code className="rounded bg-page px-1 py-0.5 text-xs">
              developer_id
            </code>{" "}
            or{" "}
            <code className="rounded bg-page px-1 py-0.5 text-xs">
              external_subject_id
            </code>
            . You can also send{" "}
            <code className="rounded bg-page px-1 py-0.5 text-xs">
              {'{ "events": [...] }'}
            </code>{" "}
            with up to 100 events.
          </p>
        </div>

        <div>
          <label htmlFor="custom-template" className={labelClass}>
            Starter template
          </label>
          <select
            id="custom-template"
            value={templateId}
            onChange={(event) => applyTemplate(event.target.value)}
            className={`mt-1 ${selectClass}`}
          >
            <option value="">Start from scratch</option>
            {CONNECTOR_TEMPLATES.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            {selectedTemplate
              ? `${selectedTemplate.description} ${selectedTemplate.note}`
              : "Pick a platform to pre-fill the authentication type and event mapping. Templates are starting points, not certified integrations."}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="custom-auth-type" className={labelClass}>
              Authentication
            </label>
            <select
              id="custom-auth-type"
              value={authType}
              onChange={(event) =>
                setAuthType(event.target.value as "signature" | "bearer")
              }
              className={`mt-1 ${selectClass}`}
            >
              <option value="signature">Signature (HMAC-SHA256)</option>
              <option value="bearer">Bearer token</option>
            </select>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {authType === "signature"
                ? "Sign every request with the integration secret. Use the same x-devrel-timestamp and x-devrel-signature headers as the universal webhook."
                : "Send Authorization: Bearer <token> with every request."}
            </p>
          </div>
          {authType === "bearer" ? (
            <div>
              <label htmlFor="custom-bearer-token" className={labelClass}>
                Bearer token
              </label>
              <input
                id="custom-bearer-token"
                type="password"
                autoComplete="off"
                value={token}
                onChange={(event) => setToken(event.target.value)}
                placeholder={
                  initialConfiguration.auth.hasToken
                    ? "Saved token. Enter a new one to replace it."
                    : "Enter a bearer token"
                }
                className={`${fieldClass} mt-1`}
              />
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {initialConfiguration.auth.hasToken
                  ? "A token is already saved. Leave this blank to keep it."
                  : "The token is stored encrypted and never shown again."}
              </p>
            </div>
          ) : null}
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-ink">Event mapping</p>
              <p className="mt-1 text-sm text-ink-muted">
                Map the event name your platform sends to a BuildTrail
                canonical event.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={resetDefaults}
                className={buttonGhost}
              >
                Reset to defaults
              </button>
              <button
                type="button"
                onClick={addMapping}
                className={buttonSecondary}
              >
                <Icon name="plus" size={16} /> Add mapping
              </button>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {mappings.map((mapping, index) => (
              <div
                key={index}
                className="grid gap-2 rounded-panel border border-border bg-surface p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
              >
                <div>
                  <label
                    htmlFor={`external-event-${index}`}
                    className="block text-xs font-medium text-ink-muted"
                  >
                    Your event name
                  </label>
                  <input
                    id={`external-event-${index}`}
                    type="text"
                    value={mapping.externalEventName}
                    onChange={(event) =>
                      updateMapping(index, {
                        externalEventName: event.target.value,
                      })
                    }
                    placeholder="e.g. key.created"
                    className={`${fieldClass} mt-1`}
                  />
                </div>
                <div>
                  <label
                    htmlFor={`canonical-event-${index}`}
                    className="block text-xs font-medium text-ink-muted"
                  >
                    BuildTrail event
                  </label>
                  <select
                    id={`canonical-event-${index}`}
                    value={mapping.canonicalEventName}
                    onChange={(event) =>
                      updateMapping(index, {
                        canonicalEventName: event.target
                          .value as ConnectorEventMapping["canonicalEventName"],
                      })
                    }
                    className={`mt-1 ${selectClass}`}
                  >
                    {canonicalEventNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => removeMapping(index)}
                  aria-label={`Remove mapping for ${mapping.externalEventName || "new event"}`}
                  className={removeButtonClass}
                >
                  <Icon name="trash" size={16} tone="red" />
                  Remove
                </button>
              </div>
            ))}
            {mappings.length === 0 ? (
              <p className="rounded-panel border border-dashed border-border bg-page p-4 text-sm text-ink-muted">
                No mappings yet. Add at least one mapping before saving.
              </p>
            ) : null}
          </div>
        </div>

        {error ? <Alert tone="danger">{error}</Alert> : null}
        {message ? <Alert tone="success">{message}</Alert> : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => void saveConfiguration()}
            className={buttonPrimary}
          >
            {pending === "save" ? "Saving..." : "Save configuration"}
          </button>
          <button
            type="button"
            disabled={
              pending !== null ||
              health === "inactive" ||
              health === "revoked"
            }
            onClick={() => void sendTest()}
            className={buttonSecondary}
          >
            {pending === "test" ? "Sending..." : "Test connection"}
          </button>
        </div>
        <p className="text-xs leading-relaxed text-ink-muted">
          Save the configuration before testing. The test uses the saved event
          mapping and authentication.
        </p>
      </div>
    </SectionCard>
  );
}
