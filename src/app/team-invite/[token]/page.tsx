import Link from "next/link";
import type { Metadata } from "next";
import AcceptTeamInviteButton from "@/components/accept-team-invite-button";
import {
  PublicCard,
  PublicShell,
  PublicStatusIcon,
} from "@/components/public-shell";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { getTeamInvitePreview, teamRoleLabel } from "@/db/services/team";
import { getCurrentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Team invitation",
  robots: { index: false, follow: false },
};

export default async function TeamInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [preview, user] = await Promise.all([
    getTeamInvitePreview(token),
    getCurrentUser(),
  ]);

  if (!preview.valid) {
    return (
      <PublicShell footer="BuildTrail · Team invitation">
        <PublicCard>
          <PublicStatusIcon tone="danger">
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="10" cy="10" r="7" />
              <path d="M10 6.5v4M10 13.5h.01" />
            </svg>
          </PublicStatusIcon>
          <h1 className="mt-4 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
            This invitation is not valid
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {preview.reason ??
              "Ask the organisation owner for a new invitation."}
          </p>
          <div className="mt-6">
            <Link href="/" className={`${buttonSecondary} w-full`}>
              Back to home
            </Link>
          </div>
        </PublicCard>
      </PublicShell>
    );
  }

  const emailMatches =
    user !== null &&
    user.email.toLowerCase() === (preview.email ?? "").toLowerCase();
  const nextPath = `/team-invite/${encodeURIComponent(token)}`;

  return (
    <PublicShell footer="BuildTrail · Team invitation">
      <PublicCard>
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Team invitation
        </p>
        <h1 className="mt-2 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
          Join {preview.organisationName}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          You have been invited as {teamRoleLabel(preview.role ?? "")}. This
          invitation was sent to {preview.email}.
        </p>

        {!user ? (
          <div className="mt-6 space-y-3">
            <p className="text-sm text-ink-muted">
              Sign in or create an account with {preview.email} to accept.
            </p>
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className={`${buttonPrimary} w-full`}
            >
              Sign in
            </Link>
            <Link
              href={`/signup?next=${encodeURIComponent(nextPath)}`}
              className={`${buttonSecondary} w-full`}
            >
              Create an account
            </Link>
          </div>
        ) : !emailMatches ? (
          <div className="mt-6 space-y-3">
            <p
              role="alert"
              className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
            >
              You are signed in as {user.email}. This invitation was sent to{" "}
              {preview.email}. Sign out and sign in with that account to accept
              it.
            </p>
            <Link href="/app" className={`${buttonSecondary} w-full`}>
              Go to workspace
            </Link>
          </div>
        ) : (
          <div className="mt-6">
            <AcceptTeamInviteButton token={token} />
          </div>
        )}
      </PublicCard>
    </PublicShell>
  );
}
