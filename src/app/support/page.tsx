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
  title: "Support",
  description:
    "Get help with BuildTrail: setup, integrations, data and privacy, and how to reach the team.",
  path: "/support",
});

const topics = [
  {
    title: "Getting started",
    body: "Create a workspace, invite teammates, add a campaign or event and connect your first integration.",
    href: "/docs",
    linkLabel: "Read the docs",
  },
  {
    title: "Integrations",
    body: "Signed webhooks, the TypeScript SDK, API usage connector, GitHub OAuth, custom connector and CSV import.",
    href: "/integrations",
    linkLabel: "See integrations",
  },
  {
    title: "Data and privacy",
    body: "Exports, retention, consent, developer removal and organisation deletion are described in the README and workspace settings.",
    href: "/product",
    linkLabel: "How the numbers stay honest",
  },
  {
    title: "System status",
    body: "Check database health and the latest scheduled job runs before reporting an outage.",
    href: "/status",
    linkLabel: "View status",
  },
] as const;

const faq = [
  [
    "Where do I start if I am new?",
    "Create a workspace, open the integrations page and connect one source. The docs walk through the signed webhook and SDK contract.",
  ],
  [
    "Why does a metric say not connected?",
    "Missing telemetry is shown as not connected instead of zero. Connect an approved integration or API usage source to populate verified activations.",
  ],
  [
    "How do I report a bug?",
    "Open a GitHub issue with the steps to reproduce, what you expected and what happened. Do not include secrets or personal data.",
  ],
  [
    "How do I request access or a team workspace?",
    "Use the contact page or create a workspace from the sign-up page. Team invitations are managed from Settings, Team.",
  ],
] as const;

export default function SupportPage() {
  const supportEmail = process.env.SUPPORT_EMAIL?.trim();
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Support", path: "/support" },
        ])}
      />
      <JsonLd data={faqJsonLd(faq)} />

      <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Support
        </p>
        <h1 className="mt-2 max-w-3xl [font-family:var(--ds-font-heading)] text-[36px] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[44px]">
          How can we help?
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
          Find setup guides, check system status or reach the team. Support
          channels are real and public; we do not use fake contact forms.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={GITHUB_ISSUES_URL}
            target="_blank"
            rel="noreferrer"
            className={buttonPrimary}
          >
            Open a GitHub issue
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <Link href="/status" className={buttonSecondary}>
            Check system status
          </Link>
        </div>
      </section>

      <MarketingSection eyebrow="Help topics" title="Start here">
        <div className="grid gap-4 sm:grid-cols-2">
          {topics.map((topic) => (
            <div
              key={topic.title}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <h3 className="text-base font-semibold text-ink">
                {topic.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {topic.body}
              </p>
              <Link
                href={topic.href}
                className="mt-3 inline-block text-sm font-semibold text-(--accent-1) underline underline-offset-2"
              >
                {topic.linkLabel}
              </Link>
            </div>
          ))}
        </div>
      </MarketingSection>

      <MarketingSection eyebrow="Contact" title="Reach the team">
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
              Open an issue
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
