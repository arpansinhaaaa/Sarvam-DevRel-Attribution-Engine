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
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Developer Activity Integrations | Webhooks, SDK and GitHub",
  description:
    "Connect developer activity with signed webhooks, the TypeScript SDK, an API usage connector, GitHub OAuth, a custom platform connector, CSV import and Sarvam CoWork.",
  path: "/integrations",
});

const methods = [
  {
    title: "Signed webhook",
    body: "Send canonical events to a per-integration endpoint. Requests are verified with HMAC-SHA256 and a replay window, and secrets are stored encrypted.",
    detail: "POST /api/integrations/[id]/events",
  },
  {
    title: "TypeScript SDK",
    body: "Use @devrel-attribution/sdk for server-side event submission with signing, timeout, retry, idempotency and typed events.",
    detail: "packages/sdk",
  },
  {
    title: "API usage connector",
    body: "Map approved API usage events such as API keys created and successful or failed API calls to verified activations.",
    detail: "Verified telemetry",
  },
  {
    title: "GitHub OAuth",
    body: "Link repositories and sync repository activity as evidence of building. GitHub activity is evidence, not automatic proof of project quality.",
    detail: "read:user and public_repo",
  },
  {
    title: "Custom platform connector",
    body: "Configure authentication, event mapping, a test connection and delivery health for your own platform.",
    detail: "POST /api/integrations/[id]/custom-events",
  },
  {
    title: "CSV import",
    body: "Upload historical data with column mapping, preview, validation, duplicate handling and imported provenance.",
    detail: "/app/import",
  },
  {
    title: "Sarvam CoWork and Managed Agents",
    body: "Connect a CoWork weekly report agent or a Managed Agent through the signed webhook so results return to the canonical pipeline.",
    detail: "Agent integration",
  },
] as const;

const faq = [
  [
    "Which integration should I start with?",
    "Start with a signed webhook or the TypeScript SDK if you control the event source. Use the API usage connector for verified product telemetry and GitHub OAuth for repository evidence.",
  ],
  [
    "How are webhook requests verified?",
    "Each integration has its own secret. Requests are signed with HMAC-SHA256 and checked against a replay window. Secrets are stored encrypted and shown once.",
  ],
  [
    "Can I import historical data?",
    "Yes. CSV import supports column mapping, preview, validation and duplicate handling. Imported rows keep imported provenance and are never silently treated as verified live events.",
  ],
  [
    "What happens if telemetry is not connected?",
    "The dashboard shows not connected instead of zero, so missing data is never mistaken for no activity.",
  ],
] as const;

export default function IntegrationsPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Integrations", path: "/integrations" },
        ])}
      />
      <JsonLd data={faqJsonLd(faq)} />

      <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Integrations
        </p>
        <h1 className="mt-2 max-w-3xl [font-family:var(--ds-font-heading)] text-[36px] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[44px]">
          Connect developer activity from the tools you already use
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
          Every integration writes to the same canonical event pipeline with a
          source type and verification status. Choose the method that matches
          your platform and the evidence you can trust.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/docs" className={buttonPrimary}>
            Read the docs
          </Link>
          <Link href="/signup" className={buttonSecondary}>
            Create workspace
          </Link>
        </div>
      </section>

      <MarketingSection eyebrow="Methods" title="Seven ways to connect">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {methods.map((method) => (
            <div
              key={method.title}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <h3 className="text-base font-semibold text-ink">
                {method.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {method.body}
              </p>
              <p className="mt-3 font-mono text-xs text-ink-muted">
                {method.detail}
              </p>
            </div>
          ))}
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

      <section className="mx-auto w-full max-w-6xl px-5 pb-14 sm:px-8">
        <div className="rounded-2xl border border-border bg-surface p-8 text-center">
          <h2 className="[font-family:var(--ds-font-heading)] text-[24px] leading-[1.2] font-semibold tracking-tight text-ink">
            Start with one source, add more when you are ready
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-muted">
            Create a workspace, add an integration and send a test event to see
            the pipeline end to end.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className={buttonPrimary}>
              Create workspace
            </Link>
            <Link href="/support" className={buttonSecondary}>
              Get support
            </Link>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
