import Link from "next/link";
import type { Metadata } from "next";
import { lookupInvite } from "@/db/services/ambassadors";
import AcceptInviteForm from "@/components/accept-invite-form";
import {
  PublicCard,
  PublicShell,
  PublicStatusIcon,
} from "@/components/public-shell";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import { getCurrentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Public landing page for ambassador invitations. The token itself is the
 * capability: it is single-use, expires after 14 days and only its hash
 * is stored.
 */
export default async function InviteLandingPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [invite, user] = await Promise.all([
    lookupInvite(token),
    getCurrentUser(),
  ]);

  return (
    <PublicShell footer="BuildTrail · Ambassador invitations · Evidence-backed programme analytics">
      <PublicCard>
        {invite.state === "valid" ? (
          <>
            <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
              Ambassador invitation
            </p>
            <h1 className="mt-2 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
              You are invited to join {invite.organisationName} as an ambassador
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              This invitation is for {invite.email}. Accepting links your
              account to the ambassador profile and activates it. The link works
              only once and expires 14 days after it was created.
            </p>
            <div className="mt-6">
              {user ? (
                <AcceptInviteForm token={token} />
              ) : (
                <div className="space-y-3">
                  <Link
                    href={`/signup?invite=${encodeURIComponent(token)}`}
                    className={`${buttonPrimary} w-full`}
                  >
                    Create your account to accept
                  </Link>
                  <p className="text-xs text-ink-muted">
                    Already have an account?{" "}
                    <Link
                      href="/login"
                      className="font-semibold text-(--accent-1) underline decoration-border underline-offset-2 hover:decoration-brand"
                    >
                      Sign in
                    </Link>{" "}
                    and open this link again.
                  </p>
                </div>
              )}
            </div>
          </>
        ) : invite.state === "expired" ? (
          <>
            <PublicStatusIcon tone="warning">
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
                <path d="M10 6v4l2.5 1.5" />
              </svg>
            </PublicStatusIcon>
            <h1 className="mt-4 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
              This invitation has expired
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Invitation links are valid for 14 days. Ask your programme manager
              to send you a new invitation.
            </p>
          </>
        ) : invite.state === "used" ? (
          <>
            <PublicStatusIcon tone="neutral">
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
                <path d="M5 10.5 8.5 14 15 7" />
              </svg>
            </PublicStatusIcon>
            <h1 className="mt-4 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
              This invitation was already used
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Invitation links work only once. If you already accepted, sign in
              to open your ambassador workspace.
            </p>
            <div className="mt-6">
              <Link href="/login" className={`${buttonPrimary} w-full`}>
                Sign in
              </Link>
            </div>
          </>
        ) : (
          <>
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
              This invitation link is not valid
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Check that you opened the complete link, or ask your programme
              manager to send a new invitation.
            </p>
            <div className="mt-6">
              <Link href="/" className={`${buttonSecondary} w-full`}>
                Back to home
              </Link>
            </div>
          </>
        )}
      </PublicCard>
    </PublicShell>
  );
}
