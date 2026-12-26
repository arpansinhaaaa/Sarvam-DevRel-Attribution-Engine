import Link from "next/link";
import type { Metadata } from "next";
import PublicRegistrationForm from "@/components/public-registration-form";
import { buttonSecondary } from "@/components/ui";
import { getCampaignSourceBySlug } from "@/db/services/campaigns";
import { DEVELOPER_REGISTRATION_PRIVACY_NOTICE } from "@/lib/consent";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Public developer registration page reached from a campaign tracking
 * link. The campaign and source are read from the query string and
 * validated against stored records before the form is shown.
 */
export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ campaign?: string; source?: string }>;
}) {
  const params = await searchParams;
  const campaignId =
    typeof params.campaign === "string" ? params.campaign.trim() : "";
  const sourceSlug =
    typeof params.source === "string" ? params.source.trim() : "";
  const source = sourceSlug ? await getCampaignSourceBySlug(sourceSlug) : null;
  const valid = Boolean(
    source && campaignId && source.campaignId === campaignId,
  );
  const accepting =
    valid && source !== null && source.isActive && source.campaignStatus !== "archived";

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
          {!valid || !source ? (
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
                This registration link is not valid
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                Check that you opened the complete link, or ask the programme
                team for a new one.
              </p>
              <div className="mt-6">
                <Link href="/" className={`w-full ${buttonSecondary}`}>
                  Back to home
                </Link>
              </div>
            </>
          ) : !accepting ? (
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
                This campaign is no longer accepting registrations
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                {source.campaignName} is closed. Contact the programme team if
                you think this is a mistake.
              </p>
              <div className="mt-6">
                <Link href="/" className={`w-full ${buttonSecondary}`}>
                  Back to home
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Developer registration
              </p>
              <h1 className="mt-2 text-xl font-semibold tracking-tight text-neutral-900">
                {source.campaignName}
              </h1>
              <p className="mt-1 text-sm text-neutral-600">
                You are registering through {source.label}
                {source.channel ? ` (${source.channel})` : ""}.
              </p>
              <div className="mt-6">
                <PublicRegistrationForm
                  campaignId={source.campaignId}
                  sourceSlug={source.sourceSlug}
                  privacyNotice={DEVELOPER_REGISTRATION_PRIVACY_NOTICE}
                />
              </div>
              <p className="mt-4 text-xs text-neutral-500">
                Already part of the programme?{" "}
                <Link
                  href="/login"
                  className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
                >
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
