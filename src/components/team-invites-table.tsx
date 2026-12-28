"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { teamRoleLabel } from "@/lib/team";

type Invite = {
  id: string;
  email: string;
  role: string;
  expiresAt: string;
  createdAt: string;
};

export default function TeamInvitesTable({
  organisationId,
  invites,
  canManage,
}: {
  organisationId: string;
  invites: Invite[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function revoke(invite: Invite) {
    setPendingId(invite.id);
    setError(null);
    try {
      const response = await fetch(
        `/api/team/invites/${invite.id}?organisationId=${organisationId}`,
        { method: "DELETE" },
      );
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not revoke the invitation.");
        return;
      }
      router.refresh();
    } catch {
      setError(
        "Could not revoke the invitation. Check your connection and try again.",
      );
    } finally {
      setPendingId(null);
    }
  }

  if (invites.length === 0) {
    return <p className="text-sm text-ink-muted">No pending invitations.</p>;
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p
          role="alert"
          className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Pending team invitations</caption>
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">Email</th>
              <th scope="col" className="py-2 pr-4 font-medium">Role</th>
              <th scope="col" className="py-2 pr-4 font-medium">Expires</th>
              {canManage ? <th scope="col" className="py-2 font-medium">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {invites.map((invite) => (
              <tr key={invite.id} className="border-b border-line">
                <td className="py-3 pr-4 text-ink">{invite.email}</td>
                <td className="py-3 pr-4 text-ink">
                  {teamRoleLabel(invite.role)}
                </td>
                <td className="py-3 pr-4 text-xs text-ink-muted">
                  {new Date(invite.expiresAt).toLocaleDateString("en-IN")}
                </td>
                {canManage ? (
                  <td className="py-3">
                    <button
                      type="button"
                      disabled={pendingId === invite.id}
                      onClick={() => void revoke(invite)}
                      className="min-h-11 rounded-md border border-error/30 px-2.5 py-1 text-xs font-medium text-error hover:bg-error-bg disabled:opacity-60"
                    >
                      {pendingId === invite.id ? "Revoking..." : "Revoke"}
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
