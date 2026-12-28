"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import CopyButton from "@/components/copy-button";
import { TEAM_ROLES, TEAM_ROLE_LABELS } from "@/lib/team";
import { selectClass } from "@/components/ui";

export default function TeamInviteForm({
  organisationId,
  canManage,
}: {
  organisationId: string;
  canManage: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>("analyst");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  if (!canManage) {
    return (
      <p className="text-sm text-ink-muted">
        Only the organisation owner can invite team members.
      </p>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    setError(null);
    setMessage(null);
    setInviteUrl(null);
    try {
      const response = await fetch("/api/team/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, email, role }),
      });
      const body = (await response.json().catch(() => null)) as
        | { error?: string; inviteUrl?: string; emailSent?: boolean }
        | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not create the invitation.");
        return;
      }
      setMessage(
        body?.emailSent
          ? "Invitation sent. The link expires in seven days."
          : "Invitation created. Email is not configured, so copy the link below and send it yourself.",
      );
      setInviteUrl(body?.inviteUrl ?? null);
      setEmail("");
      router.refresh();
    } catch {
      setError(
        "Could not create the invitation. Check your connection and try again.",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded-lg border border-border px-3 py-1.5 text-sm outline-none transition-colors focus:border-brand";
  const labelClass = "block text-xs font-medium text-ink";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
        <div>
          <label htmlFor="team-invite-email" className={labelClass}>
            Email
          </label>
          <input
            id="team-invite-email"
            type="email"
            required
            maxLength={200}
            placeholder="teammate@company.com"
            aria-describedby={error ? "team-invite-error" : undefined}
            aria-invalid={error ? true : undefined}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="team-invite-role" className={labelClass}>
            Role
          </label>
          <select
            id="team-invite-role"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            className={`mt-1 w-full ${selectClass}`}
          >
            {TEAM_ROLES.map((value) => (
              <option key={value} value={value}>
                {TEAM_ROLE_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-lg bg-brand px-4 text-sm font-medium text-on-brand disabled:opacity-60"
        >
          {pending ? "Inviting..." : "Send invite"}
        </button>
      </div>
      {error ? (
        <p
          id="team-invite-error"
          role="alert"
          className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-md bg-success-bg px-3 py-2 text-sm text-success">
          {message}
        </p>
      ) : null}
      {inviteUrl ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface-muted p-3">
          <code className="break-all text-xs text-ink">{inviteUrl}</code>
          <CopyButton value={inviteUrl} label="Copy link" />
        </div>
      ) : null}
    </form>
  );
}
