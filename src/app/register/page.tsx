import Link from "next/link";
import type { Metadata } from "next";
import PublicRegistrationForm from "@/components/public-registration-form";
import {
  PublicCard,
  PublicShell,
  PublicStatusIcon,
} from "@/components/public-shell";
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
  searchParams: Promise<{
    campaign?: string;
    source?: string;
    ref?: string;
  }>;
}) {
  const params = await searchParams;
  const campaignId =
    typeof params.campaign === "string" ? params.campaign.trim() : "";
  const sourceSlug =
    typeof params.source === "string" ? params.source.trim() : "";
  const referralCode =
    typeof params.ref === "string" ? params.ref.trim().slice(0, 120) : "";
  const source = sourceSlug ? await getCampaignSourceBySlug(sourceSlug) : null;
  const valid = Boolean(
    source && campaignId && source.campaignId === campaignId,
  );
  const accepting =
    valid &&
    source !== null &&
    source.isActive &&
    source.campaignStatus !== "archived";

  return (
    <PublicShell footer="BuildTrail · Developer registration · Evidence-backed programme analytics">
      <PublicCard>
        {!valid || !source ? (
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
              This registration link is not valid
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Check that you opened the complete link, or ask the programme team
              for a new one.
            </p>
            <div className="mt-6">
              <Link href="/" className={`${buttonSecondary} w-full`}>
                Back to home
              </Link>
            </div>
          </>
        ) : !accepting ? (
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
              This campaign is no longer accepting registrations
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              {source.campaignName} is closed. Contact the programme team if you
              think this is a mistake.
            </p>
            <div className="mt-6">
              <Link href="/" className={`${buttonSecondary} w-full`}>
                Back to home
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
              Developer registration
            </p>
            <h1 className="mt-2 [font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
              {source.campaignName}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              You are registering through {source.label}
              {source.channel ? ` (${source.channel})` : ""}.
            </p>
            <div className="mt-6">
              <PublicRegistrationForm
                campaignId={source.campaignId}
                sourceSlug={source.sourceSlug}
                privacyNotice={DEVELOPER_REGISTRATION_PRIVACY_NOTICE}
                referralCode={referralCode || undefined}
              />
            </div>
            <p className="mt-4 text-xs text-ink-muted">
              Already part of the programme?{" "}
              <Link
                href="/login"
                className="font-semibold text-(--accent-1) underline decoration-border underline-offset-2 hover:decoration-brand"
              >
                Sign in
              </Link>
            </p>
          </>
        )}
      </PublicCard>
    </PublicShell>
  );
}
