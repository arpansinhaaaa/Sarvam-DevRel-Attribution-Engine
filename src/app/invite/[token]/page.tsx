import Link from "next/link";
import { lookupInvite } from "@/db/services/ambassadors";
import AcceptInviteForm from "@/components/accept-invite-form";
import { getCurrentUser } from "@/lib/server/session";

export const dynamic = "force-dynamic";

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
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
      <div className="w-full max-w-md rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
        {invite.state === "valid" ? (
          <>
            <h1 className="text-xl font-semibold text-neutral-900">
              You are invited to join {invite.organisationName} as an
              ambassador
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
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
                    className="block w-full rounded-md bg-neutral-900 px-3 py-2 text-center text-sm font-medium text-white"
                  >
                    Create your account to accept
                  </Link>
                  <p className="text-xs text-neutral-600">
                    Already have an account? Sign in from the login page,
                    then open this link again.
                  </p>
                </div>
              )}
            </div>
          </>
        ) : invite.state === "expired" ? (
          <>
            <h1 className="text-xl font-semibold text-neutral-900">
              This invitation has expired
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
              Invitation links are valid for 14 days. Ask your programme
              manager to send you a new invitation.
            </p>
          </>
        ) : invite.state === "used" ? (
          <>
            <h1 className="text-xl font-semibold text-neutral-900">
              This invitation was already used
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
              Invitation links work only once. If you already accepted,
              sign in to open your ambassador workspace.
            </p>
            <div className="mt-6">
              <Link
                href="/login"
                className="block w-full rounded-md bg-neutral-900 px-3 py-2 text-center text-sm font-medium text-white"
              >
                Sign in
              </Link>
            </div>
          </>
        ) : (
          <>
            <h1 className="text-xl font-semibold text-neutral-900">
              This invitation link is not valid
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
            Check that you opened the complete link, or ask your programme
              manager to send a new invitation.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
