import Link from "next/link";
import type { Metadata } from "next";
import { lookupInvite } from "@/db/services/ambassadors";
import AcceptInviteForm from "@/components/accept-invite-form";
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
    <main className="flex min-h-screen flex-col bg-neutral-50">
      <header className="px-6 py-5">
        <Link href="/" className="inline-flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white">
            D
          </span>
          <span className="text-sm font-semibold tracking-tight text-neutral-900">
            DevRel Attribution Engine
          </span>
        </Link>
      </header>

      <div className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white p-8 shadow-sm">
          {invite.state === "valid" ? (
            <>
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Ambassador invitation
              </p>
              <h1 className="mt-2 text-xl font-semibold tracking-tight text-neutral-900">
                You are invited to join {invite.organisationName} as an
                ambassador
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                This invitation is for {invite.email}. Accepting links your
                account to the ambassador profile and activates it. The link
                works only once and expires 14 days after it was created.
              </p>
              <div className="mt-6">
                {user ? (
                  <AcceptInviteForm token={token} />
                ) : (
                  <div className="space-y-3">
                    <Link
                      href={`/signup?invite=${encodeURIComponent(token)}`}
                      className={`w-full ${buttonPrimary}`}
                    >
                      Create your account to accept
                    </Link>
                    <p className="text-xs text-neutral-600">
                      Already have an account?{" "}
                      <Link
                        href="/login"
                        className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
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
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-1 ring-amber-200">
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
              </div>
              <h1 className="mt-4 text-xl font-semibold tracking-tight text-neutral-900">
                This invitation has expired
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Invitation links are valid for 14 days. Ask your programme
                manager to send you a new invitation.
              </p>
            </>
          ) : invite.state === "used" ? (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-neutral-500 ring-1 ring-neutral-200">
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
              </div>
              <h1 className="mt-4 text-xl font-semibold tracking-tight text-neutral-900">
                This invitation was already used
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Invitation links work only once. If you already accepted, sign
                in to open your ambassador workspace.
              </p>
              <div className="mt-6">
                <Link
                  href="/login"
                  className={`w-full ${buttonPrimary}`}
                >
                  Sign in
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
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
              </div>
              <h1 className="mt-4 text-xl font-semibold tracking-tight text-neutral-900">
                This invitation link is not valid
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Check that you opened the complete link, or ask your programme
                manager to send a new invitation.
              </p>
              <div className="mt-6">
                <Link
                  href="/"
                  className={`w-full ${buttonSecondary}`}
                >
                  Back to home
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
