import Link from "next/link";
import type { Metadata } from "next";
import {
  JsonLd,
  MarketingSection,
  MarketingShell,
} from "@/components/marketing-shell";
import { buttonPrimary, buttonSecondary } from "@/components/ui";
import {
  breadcrumbJsonLd,
  buildPageMetadata,
  faqJsonLd,
  GITHUB_ISSUES_URL,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact and Request Access",
  description:
    "Request access to BuildTrail, report an issue or ask a question about developer programme attribution.",
  path: "/contact",
});

const faq = [
  [
    "How do I request access?",
    "Create a workspace from the sign-up page. If you need a team workspace or have a question before starting, reach out through GitHub issues or the support email when one is listed.",
  ],
  [
    "Where should I report a bug?",
    "Open an issue on the public GitHub repository with the steps to reproduce, what you expected and what happened.",
  ],
  [
    "Can I ask about a specific integration?",
    "Yes. Include the integration method you are using, such as signed webhook, SDK, API usage connector, GitHub or CSV import, so the answer can be specific.",
  ],
] as const;

export default function ContactPage() {
  const supportEmail = process.env.SUPPORT_EMAIL?.trim();
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />
      <JsonLd data={faqJsonLd(faq)} />

      <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Contact
        </p>
        <h1 className="mt-2 max-w-3xl [font-family:var(--ds-font-heading)] text-[36px] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[44px]">
          Contact and request access
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
          Start a workspace, report an issue or ask a question about developer
          programme attribution. We do not publish a phone number or a fake
          contact form.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/signup" className={buttonPrimary}>
            Request access
          </Link>
          <a
            href={GITHUB_ISSUES_URL}
            target="_blank"
            rel="noreferrer"
            className={buttonSecondary}
          >
            Open a GitHub issue
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </section>

      <MarketingSection eyebrow="Channels" title="How to reach us">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-semibold text-ink">GitHub issues</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Best for bugs, integration questions and feature requests. The
              repository is public, so include only information you are happy
              to share.
            </p>
            <a
              href={GITHUB_ISSUES_URL}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-block text-sm font-semibold text-(--accent-1) underline underline-offset-2"
            >
              github.com/arpansinhaaaa/Sarvam-DevRel-Attribution-Engine/issues
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-base font-semibold text-ink">Email</h3>
            {supportEmail ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  For private questions, email the support address below.
                </p>
                <a
                  href={`mailto:${supportEmail}`}
                  className="mt-3 inline-block text-sm font-semibold text-(--accent-1) underline underline-offset-2"
                >
                  {supportEmail}
                </a>
              </>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                No support email is configured for this deployment. Use GitHub
                issues, or set SUPPORT_EMAIL to show an email address here.
              </p>
            )}
          </div>
        </div>
      </MarketingSection>

      <MarketingSection eyebrow="Questions" title="Common questions">
        <dl className="space-y-4">
          {faq.map(([question, answer]) => (
            <div
              key={question}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <dt className="text-base font-semibold text-ink">{question}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-ink-muted">
                {answer}
              </dd>
            </div>
          ))}
        </dl>
      </MarketingSection>
    </MarketingShell>
  );
}
