"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  RETENTION_ACTIVITY_EVENTS,
  RETENTION_WINDOW_OPTIONS,
  type ActivationPreviewMetrics,
} from "@/lib/activation-blueprint";
import { selectClass } from "@/components/ui";
import { formatEventName } from "@/lib/format";

export type ActivationDefinitionInitial = {
  name: string;
  requiredEvents: string[];
  supportingEvents: string[];
  timeWindowDays: number;
  builderCriteria: { projectStatus: "approved" | "any" };
  retentionCriteria: { windowDays: number; activityEvents: string[] };
  verificationRules: { requireVerified: boolean };
};

const inputClass =
  "mt-1 w-full rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand";

function formatPercent(value: number | null): string {
  if (value === null) return "Not enough data";
  return `${Math.round(value * 100)}%`;
}

export default function ActivationDefinitionForm({
  organisationId,
  canConfigure,
  eventNames,
  mode = "create",
  definitionId,
  initial,
}: {
  organisationId: string;
  canConfigure: boolean;
  eventNames: readonly string[];
  mode?: "create" | "edit";
  definitionId?: string;
  initial?: ActivationDefinitionInitial;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [requiredEvents, setRequiredEvents] = useState<string[]>(
    initial?.requiredEvents ?? ["first_api_call_succeeded"],
  );
  const [supportingEvents, setSupportingEvents] = useState<string[]>(
    initial?.supportingEvents ?? ["api_key_created"],
  );
  const [timeWindowDays, setTimeWindowDays] = useState(
    initial?.timeWindowDays ?? 30,
  );
  const [builderProjectStatus, setBuilderProjectStatus] = useState<
    "approved" | "any"
  >(initial?.builderCriteria.projectStatus ?? "approved");
  const [retentionWindowDays, setRetentionWindowDays] = useState(
    initial?.retentionCriteria.windowDays ?? 30,
  );
  const [retentionActivityEvents, setRetentionActivityEvents] = useState<
    string[]
  >(
    initial?.retentionCriteria.activityEvents ?? [
      "api_call_succeeded",
      "repeated_api_usage",
      "first_api_call_succeeded",
    ],
  );
  const [requireVerified, setRequireVerified] = useState(
    initial?.verificationRules.requireVerified ?? true,
  );
  const [preview, setPreview] = useState<ActivationPreviewMetrics | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [previewPending, setPreviewPending] = useState(false);
  const submittingRef = useRef(false);

  if (!canConfigure) {
    return (
      <p className="text-sm text-ink-muted">
        Only organisation owners and admins can create or edit activation
        blueprints.
      </p>
    );
  }

  function toggle(
    list: string[],
    setList: (value: string[]) => void,
    eventName: string,
  ) {
    setList(
      list.includes(eventName)
        ? list.filter((item) => item !== eventName)
        : [...list, eventName],
    );
  }

  function payload() {
    return {
      organisationId,
      name,
      requiredEvents,
      supportingEvents,
      timeWindowDays,
      builderCriteria: { projectStatus: builderProjectStatus },
      retentionCriteria: {
        windowDays: retentionWindowDays,
        activityEvents: retentionActivityEvents,
      },
      verificationRules: { requireVerified },
    };
  }

  async function handlePreview() {
    if (previewPending) return;
    setPreviewPending(true);
    setError(null);
    try {
      const response = await fetch("/api/activation-definitions/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload()),
      });
      const body = (await response.json().catch(() => null)) as {
        metrics?: ActivationPreviewMetrics;
        error?: string;
      } | null;
      if (!response.ok || !body?.metrics) {
        setError(body?.error ?? "Could not preview the blueprint metrics.");
        return;
      }
      setPreview(body.metrics);
    } catch {
      setError(
        "Could not preview the blueprint metrics. Check your connection and try again.",
      );
    } finally {
      setPreviewPending(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response =
        mode === "edit" && definitionId
          ? await fetch(`/api/activation-definitions/${definitionId}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload()),
            })
          : await fetch("/api/activation-definitions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload()),
            });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(
          body?.error ??
            (mode === "edit"
              ? "Could not save the activation blueprint."
              : "Could not create the activation blueprint."),
        );
        return;
      }
      setMessage(
        mode === "edit"
          ? "Activation blueprint saved. Metrics now use this definition."
          : "Activation blueprint created. Metrics now use this definition.",
      );
      if (mode === "create") setName("");
      router.refresh();
    } catch {
      setError(
        "Could not save the activation blueprint. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`activation-name-${definitionId ?? "new"}`}
            className="block text-xs font-medium text-ink"
          >
            Blueprint name
          </label>
          <input
            id={`activation-name-${definitionId ?? "new"}`}
            type="text"
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. First API call within 30 days"
            aria-describedby={error ? "activation-error" : undefined}
            aria-invalid={error ? true : undefined}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label
            htmlFor={`activation-window-${definitionId ?? "new"}`}
            className="block text-xs font-medium text-ink"
          >
            Activation time window (days)
          </label>
          <input
            id={`activation-window-${definitionId ?? "new"}`}
            type="number"
            min={1}
            max={365}
            value={timeWindowDays}
            onChange={(event) =>
              setTimeWindowDays(Number(event.target.value))
            }
            className={`${inputClass} tabular-nums`}
          />
        </div>
      </div>

      <fieldset>
        <legend className="text-xs font-medium text-ink">
          Required events (what counts as activation)
        </legend>
        <p className="mt-1 text-xs text-ink-muted">
          A developer is activated when every selected event happens inside
          the time window.
        </p>
        <div className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {eventNames.map((eventName) => (
            <label
              key={`required-${eventName}`}
              className="flex items-center gap-2 text-sm text-ink-muted"
            >
              <input
                type="checkbox"
                checked={requiredEvents.includes(eventName)}
                onChange={() =>
                  toggle(requiredEvents, setRequiredEvents, eventName)
                }
              />
              {formatEventName(eventName)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-xs font-medium text-ink">
          Optional events (supporting evidence)
        </legend>
        <div className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {eventNames.map((eventName) => (
            <label
              key={`supporting-${eventName}`}
              className="flex items-center gap-2 text-sm text-ink-muted"
            >
              <input
                type="checkbox"
                checked={supportingEvents.includes(eventName)}
                onChange={() =>
                  toggle(supportingEvents, setSupportingEvents, eventName)
                }
              />
              {formatEventName(eventName)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`activation-builder-${definitionId ?? "new"}`}
            className="block text-xs font-medium text-ink"
          >
            What counts as a builder
          </label>
          <select
            id={`activation-builder-${definitionId ?? "new"}`}
            value={builderProjectStatus}
            onChange={(event) =>
              setBuilderProjectStatus(
                event.target.value === "any" ? "any" : "approved",
              )
            }
            className={`mt-1 w-full ${selectClass}`}
          >
            <option value="approved">An approved project submission</option>
            <option value="any">Any project submission</option>
          </select>
        </div>
        <div>
          <label
            htmlFor={`activation-retention-${definitionId ?? "new"}`}
            className="block text-xs font-medium text-ink"
          >
            Retention window (days after activation)
          </label>
          <select
            id={`activation-retention-${definitionId ?? "new"}`}
            value={retentionWindowDays}
            onChange={(event) =>
              setRetentionWindowDays(Number(event.target.value))
            }
            className={`mt-1 w-full ${selectClass}`}
          >
            {RETENTION_WINDOW_OPTIONS.map((days) => (
              <option key={days} value={days}>
                {days} days
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className="text-xs font-medium text-ink">
          What counts as retention
        </legend>
        <p className="mt-1 text-xs text-ink-muted">
          A developer is retained when one of these events happens after the
          retention window.
        </p>
        <div className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-4">
          {RETENTION_ACTIVITY_EVENTS.map((eventName) => (
            <label
              key={`retention-${eventName}`}
              className="flex items-center gap-2 text-sm text-ink-muted"
            >
              <input
                type="checkbox"
                checked={retentionActivityEvents.includes(eventName)}
                onChange={() =>
                  toggle(
                    retentionActivityEvents,
                    setRetentionActivityEvents,
                    eventName,
                  )
                }
              />
              {formatEventName(eventName)}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="flex items-center gap-2 text-sm text-ink-muted">
        <input
          type="checkbox"
          checked={requireVerified}
          onChange={(event) => setRequireVerified(event.target.checked)}
        />
        Only verified integration or admin events count
      </label>

      {error ? (
        <p
          id="activation-error"
          role="alert"
          className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p
          role="status"
          className="rounded-md bg-success-bg px-3 py-2 text-sm text-success"
        >
          {message}
        </p>
      ) : null}

      {preview ? (
        <div
          role="status"
          className="rounded-xl border border-border bg-surface-muted p-4"
        >
          <p className="text-sm font-semibold text-ink">
            Preview with this blueprint
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-xs text-ink-muted">Acquired developers</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {preview.acquiredDevelopers}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Activated developers</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {preview.activatedDevelopers}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Activation rate</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {formatPercent(preview.activationRate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Verified builders</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {preview.verifiedBuilders}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Builder conversion</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {formatPercent(preview.builderConversion)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Retained developers</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {preview.retainedDevelopers}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Retention rate</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {formatPercent(preview.retentionRate)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Repeat API users</dt>
              <dd className="font-semibold tabular-nums text-ink">
                {preview.repeatApiUsers}
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-ink-muted">
            Coverage: telemetry{" "}
            {preview.coverage.telemetryConnected ? "connected" : "not connected"}
            , registrations {preview.coverage.registrations ? "present" : "missing"}
            , attendance {preview.coverage.attendance ? "present" : "missing"}
            , projects {preview.coverage.projects ? "present" : "missing"}.
            {preview.incompleteRetention > 0
              ? ` ${preview.incompleteRetention} activated developers are still inside the retention window.`
              : ""}
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void handlePreview()}
          disabled={previewPending || requiredEvents.length === 0}
          className="min-h-11 rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-60"
        >
          {previewPending ? "Previewing..." : "Preview metrics"}
        </button>
        <button
          type="submit"
          disabled={pending || requiredEvents.length === 0}
          className="min-h-11 rounded-lg bg-brand px-3 py-1.5 text-sm font-medium text-on-brand disabled:opacity-60"
        >
          {pending
            ? mode === "edit"
              ? "Saving..."
              : "Creating..."
            : mode === "edit"
              ? "Save blueprint"
              : "Create blueprint"}
        </button>
      </div>
    </form>
  );
}
