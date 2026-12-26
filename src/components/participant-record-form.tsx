"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { maskEmail } from "@/lib/consent";

export default function ParticipantRecordForm({
  eventId,
  organisationId,
  kind,
  participants,
}: {
  eventId: string;
  organisationId: string;
  kind: "registration" | "attendance";
  participants: Array<{
    id: string;
    displayName: string | null;
    emailProtected: string | null;
  }>;
}) {
  const router = useRouter();
  const [participantId, setParticipantId] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  const endpoint =
    kind === "registration"
      ? `/api/events/${eventId}/registrations`
      : `/api/events/${eventId}/attendance`;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);

    const payload: Record<string, unknown> = { organisationId };
    if (participantId) {
      payload.participantId = participantId;
    } else {
      payload.participant = {
        ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
        ...(email.trim() ? { email: email.trim() } : {}),
      };
    }

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? `Could not record ${kind}.`);
        return;
      }
      const body = (await response.json()) as { created: boolean };
      setMessage(
        body.created
          ? `${kind === "registration" ? "Registration" : "Attendance"} recorded.`
          : "Already recorded for this participant; duplicate ignored.",
      );
      setParticipantId("");
      setDisplayName("");
      setEmail("");
      router.refresh();
    } catch {
      setError(
        `Could not record ${kind}. Check your connection and try again.`,
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-neutral-300 px-2 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label
          htmlFor={`${kind}-participant`}
          className="block text-xs font-medium text-neutral-700"
        >
          Existing participant
        </label>
        <select
          id={`${kind}-participant`}
          value={participantId}
          onChange={(event) => setParticipantId(event.target.value)}
          className={inputClass}
        >
          <option value="">New participant</option>
          {participants.map((participant) => (
            <option key={participant.id} value={participant.id}>
              {participant.displayName ?? "Unnamed participant"}
              {participant.emailProtected
                ? ` (${maskEmail(participant.emailProtected)})`
                : ""}
            </option>
          ))}
        </select>
      </div>
      {!participantId ? (
        <>
          <div>
            <label
              htmlFor={`${kind}-name`}
              className="block text-xs font-medium text-neutral-700"
            >
              Participant name
            </label>
            <input
              id={`${kind}-name`}
              type="text"
              maxLength={100}
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label
              htmlFor={`${kind}-email`}
              className="block text-xs font-medium text-neutral-700"
            >
              Email (optional, stored protected)
            </label>
            <input
              id={`${kind}-email`}
              type="email"
              maxLength={200}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </div>
        </>
      ) : null}
      {error ? <p className="text-xs text-red-700">{error}</p> : null}
      {message ? (
        <p className="text-xs text-green-700">{message}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60"
      >
        {pending
          ? "Recording..."
          : kind === "registration"
            ? "Record registration"
            : "Record attendance"}
      </button>
    </form>
  );
}
