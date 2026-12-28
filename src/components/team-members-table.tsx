"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TEAM_ROLES, TEAM_ROLE_LABELS, teamRoleLabel } from "@/lib/team";
import { selectClass } from "@/components/ui";

type Member = {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};

export default function TeamMembersTable({
  organisationId,
  members,
  canManage,
  currentUserId,
}: {
  organisationId: string;
  members: Member[];
  canManage: boolean;
  currentUserId: string;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function changeRole(memberId: string, role: string) {
    setPendingId(memberId);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(`/api/team/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, role }),
      });
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not change the role.");
        return;
      }
      setMessage("Role updated.");
      router.refresh();
    } catch {
      setError("Could not change the role. Check your connection and try again.");
    } finally {
      setPendingId(null);
    }
  }

  async function removeMember(member: Member) {
    if (!window.confirm(`Remove ${member.name} from the team?`)) return;
    setPendingId(member.id);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch(
        `/api/team/members/${member.id}?organisationId=${organisationId}`,
        { method: "DELETE" },
      );
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not remove the team member.");
        return;
      }
      setMessage("Team member removed.");
      router.refresh();
    } catch {
      setError(
        "Could not remove the team member. Check your connection and try again.",
      );
    } finally {
      setPendingId(null);
    }
  }

  async function transferOwnership(member: Member) {
    if (
      !window.confirm(
        `Transfer ownership to ${member.name}? You will become an admin.`,
      )
    ) {
      return;
    }
    setPendingId(member.id);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/team/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId, memberId: member.id }),
      });
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not transfer ownership.");
        return;
      }
      setMessage("Ownership transferred.");
      router.refresh();
    } catch {
      setError(
        "Could not transfer ownership. Check your connection and try again.",
      );
    } finally {
      setPendingId(null);
    }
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
      {message ? (
        <p className="rounded-md bg-success-bg px-3 py-2 text-sm text-success">
          {message}
        </p>
      ) : null}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Team members</caption>
          <thead>
            <tr className="border-b border-border text-xs uppercase tracking-wide text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">Member</th>
              <th scope="col" className="py-2 pr-4 font-medium">Role</th>
              <th scope="col" className="py-2 pr-4 font-medium">Joined</th>
              {canManage ? <th scope="col" className="py-2 font-medium">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {members.map((member) => {
              const isOwner = member.role === "organisation_owner";
              const isSelf = member.userId === currentUserId;
              return (
                <tr key={member.id} className="border-b border-line align-top">
                  <td className="py-3 pr-4">
                    <p className="font-medium text-ink">
                      {member.name}
                      {isSelf ? (
                        <span className="ml-2 text-xs text-ink-muted">
                          (you)
                        </span>
                      ) : null}
                    </p>
                    <p className="text-xs text-ink-muted">{member.email}</p>
                  </td>
                  <td className="py-3 pr-4">
                    {canManage && !isOwner ? (
                      <select
                        aria-label={`Role for ${member.name}`}
                        value={member.role}
                        disabled={pendingId === member.id}
                        onChange={(event) =>
                          void changeRole(member.id, event.target.value)
                        }
                        className={selectClass}
                      >
                        {TEAM_ROLES.map((value) => (
                          <option key={value} value={value}>
                            {TEAM_ROLE_LABELS[value]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-ink">
                        {teamRoleLabel(member.role)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-4 text-xs text-ink-muted">
                    {new Date(member.createdAt).toLocaleDateString("en-IN")}
                  </td>
                  {canManage ? (
                    <td className="py-3">
                      {!isOwner && !isSelf ? (
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={pendingId === member.id}
                            onClick={() => void transferOwnership(member)}
                            className="min-h-11 rounded-lg border border-border-strong px-2.5 py-1 text-xs font-medium text-ink hover:bg-surface-subtle disabled:opacity-60"
                          >
                            Make owner
                          </button>
                          <button
                            type="button"
                            disabled={pendingId === member.id}
                            onClick={() => void removeMember(member)}
                            className="min-h-11 rounded-md border border-error/30 px-2.5 py-1 text-xs font-medium text-error hover:bg-error-bg disabled:opacity-60"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-ink-muted">-</span>
                      )}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
