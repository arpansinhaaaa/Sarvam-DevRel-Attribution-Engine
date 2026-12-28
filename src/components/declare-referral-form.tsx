"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  Alert,
  buttonPrimary,
  labelClass,
  selectClass,
} from "@/components/ui";

export type ReferralOption = {
  id: string;
  displayName: string;
};

/**
 * Lets a programme team member declare who referred a developer. The
 * relationship is stored as a declared referral and never inferred.
 */
export default function DeclareReferralForm({
  participantId,
  organisationId,
  ambassadors,
  developers,
  canManage,
}: {
  participantId: string;
  organisationId: string;
  ambassadors: ReferralOption[];
  developers: ReferralOption[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = useRef(false);

  if (!canManage) {
    return (
      <p className="text-sm text-ink-muted">
        Only owners, admins and programme managers can declare referrals.
      </p>
    );
  }

  if (ambassadors.length === 0 && developers.length === 0) {
    return (
      <p className="text-sm text-ink-muted">
        Invite an ambassador or add another developer first, then declare the
        referral here.
      </p>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlightRef.current || !value) return;
    inFlightRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);
    const [kind, referrerId] = value.split(":");
    try {
      const response = await fetch(
        `/api/participants/${participantId}/referral`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organisationId,
            ...(kind === "ambassador"
              ? { referrerAmbassadorId: referrerId }
              : { referrerParticipantId: referrerId }),
          }),
        },
      );
      if (!response.ok) {
        const body = (await response
          .json()
          .catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not declare the referral.");
        return;
      }
      const body = (await response.json()) as { created: boolean };
      setMessage(
        body.created
          ? "Referral declared."
          : "A referral already exists for this developer.",
      );
      setValue("");
      router.refresh();
    } catch {
      setError("Could not declare the referral. Check your connection and try again.");
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div>
        <label htmlFor="declared-referrer" className={labelClass}>
          Referrer
        </label>
        <select
          id="declared-referrer"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={`mt-1 ${selectClass}`}
        >
          <option value="">Choose an ambassador or developer</option>
          {ambassadors.length > 0 ? (
            <optgroup label="Ambassadors">
              {ambassadors.map((ambassador) => (
                <option
                  key={ambassador.id}
                  value={`ambassador:${ambassador.id}`}
                >
                  {ambassador.displayName}
                </option>
              ))}
            </optgroup>
          ) : null}
          {developers.length > 0 ? (
            <optgroup label="Developers">
              {developers.map((developer) => (
                <option
                  key={developer.id}
                  value={`developer:${developer.id}`}
                >
                  {developer.displayName}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          Declared referrals are stored with method declared and an audit
          record. They are never inferred from names, colleges or email.
        </p>
      </div>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {message ? <Alert tone="success">{message}</Alert> : null}
      <button
        type="submit"
        disabled={pending || !value}
        className={buttonPrimary}
      >
        {pending ? "Declaring..." : "Declare referral"}
      </button>
    </form>
  );
}
