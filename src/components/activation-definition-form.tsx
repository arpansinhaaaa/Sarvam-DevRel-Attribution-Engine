"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

export default function ActivationDefinitionForm({
  organisationId,
  canConfigure,
  eventNames,
}: {
  organisationId: string;
  canConfigure: boolean;
  eventNames: readonly string[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [requiredEvents, setRequiredEvents] = useState<string[]>([
    "first_api_call_succeeded",
  ]);
  const [supportingEvents, setSupportingEvents] = useState<string[]>([
    "api_key_created",
  ]);
  const [timeWindowDays, setTimeWindowDays] = useState(30);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  if (!canConfigure) {
    return (
      <p className="text-sm text-neutral-600">
        Only organisation owners and admins can create activation definitions.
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

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/activation-definitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          name,
          requiredEvents,
          supportingEvents,
          timeWindowDays,
        }),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not create the activation definition.");
        return;
      }
      setMessage("Activation definition created.");
      setName("");
      router.refresh();
    } catch {
      setError(
        "Could not create the activation definition. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="activation-name"
            className="block text-xs font-medium text-neutral-700"
          >
            Name
          </label>
          <input
            id="activation-name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g. First API call within 30 days"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900"
          />
        </div>
        <div>
          <label
            htmlFor="activation-window"
            className="block text-xs font-medium text-neutral-700"
          >
            Time window (days)
          </label>
          <input
            id="activation-window"
            type="number"
            min={1}
            max={365}
            value={timeWindowDays}
            onChange={(event) =>
              setTimeWindowDays(Number(event.target.value))
            }
            className="mt-1 w-full rounded-lg border border-neutral-300 px-3 py-1.5 text-sm tabular-nums outline-none transition-colors focus:border-neutral-900"
          />
        </div>
      </div>
      <fieldset>
        <legend className="text-xs font-medium text-neutral-700">
          Required events
        </legend>
        <div className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {eventNames.map((eventName) => (
            <label
              key={`required-${eventName}`}
              className="flex items-center gap-2 text-sm text-neutral-700"
            >
              <input
                type="checkbox"
                checked={requiredEvents.includes(eventName)}
                onChange={() =>
                  toggle(requiredEvents, setRequiredEvents, eventName)
                }
              />
              {eventName}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-xs font-medium text-neutral-700">
          Supporting events
        </legend>
        <div className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
          {eventNames.map((eventName) => (
            <label
              key={`supporting-${eventName}`}
              className="flex items-center gap-2 text-sm text-neutral-700"
            >
              <input
                type="checkbox"
                checked={supportingEvents.includes(eventName)}
                onChange={() =>
                  toggle(supportingEvents, setSupportingEvents, eventName)
                }
              />
              {eventName}
            </label>
          ))}
        </div>
      </fieldset>
      {error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
          {message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending || requiredEvents.length === 0}
        className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending ? "Creating..." : "Create activation definition"}
      </button>
    </form>
  );
}
