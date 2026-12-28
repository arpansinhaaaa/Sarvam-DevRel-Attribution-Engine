import Link from "next/link";
import TeamInviteForm from "@/components/team-invite-form";
import TeamInvitesTable from "@/components/team-invites-table";
import TeamMembersTable from "@/components/team-members-table";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import { listTeamInvites, listTeamMembers } from "@/db/services/team";
import { canManageTeam, canViewTeam } from "@/lib/rbac";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Team" />;
  }
  if (!canViewTeam(membership.role)) {
    return (
      <div className="max-w-3xl space-y-6">
        <PageHeader
          title="Team"
          description="Manage who can access this workspace."
        />
        <SectionCard title="Access denied">
          <p className="text-sm text-ink-muted">
            Only organisation owners and admins can view the team.
          </p>
        </SectionCard>
      </div>
    );
  }

  const [members, invites] = await Promise.all([
    listTeamMembers(membership.organisationId),
    listTeamInvites(membership.organisationId),
  ]);
  const canManage = canManageTeam(membership.role);

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Team"
        description={`${membership.organisationName} · Invite teammates, assign roles and manage ownership.`}
        actions={
          <Link
            href="/app/settings"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            Back to settings
          </Link>
        }
      />

      <SectionCard
        title="Invite a team member"
        description="Invitations expire after seven days. The invitee must sign in with the invited email address."
      >
        <TeamInviteForm
          organisationId={membership.organisationId}
          canManage={canManage}
        />
      </SectionCard>

      <SectionCard
        title="Team members"
        description="Roles control what each person can view and change. The owner can transfer ownership to another member."
      >
        <TeamMembersTable
          organisationId={membership.organisationId}
          members={members.map((member) => ({
            ...member,
            createdAt: member.createdAt.toISOString(),
          }))}
          canManage={canManage}
          currentUserId={context.user.id}
        />
      </SectionCard>

      <SectionCard
        title="Pending invitations"
        description="Revoke an invitation to invalidate its link immediately."
      >
        <TeamInvitesTable
          organisationId={membership.organisationId}
          invites={invites.map((invite) => ({
            id: invite.id,
            email: invite.email,
            role: invite.role,
            expiresAt: invite.expiresAt.toISOString(),
            createdAt: invite.createdAt.toISOString(),
          }))}
          canManage={canManage}
        />
      </SectionCard>
    </div>
  );
}
