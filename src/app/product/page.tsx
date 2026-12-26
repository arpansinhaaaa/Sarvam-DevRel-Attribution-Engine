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
  title: "Developer Relations Analytics and Attribution",
  description:
    "Measure developer acquisition, API adoption, building activity and retention across your developer programmes with evidence behind every number.",
  path: "/product",
});

const faq = [
  [
    "What is DevRel attribution?",
    "DevRel attribution connects developer programme acquisition sources, such as campaigns, events and ambassadors, to measurable developer outcomes like API adoption, project submissions and retention.",
  ],
  [
    "How do you measure developer activation?",
    "Define meaningful activation events, such as a first successful API call or a completed development workflow, and measure them using authorised telemetry. Registrations and clicks never count as activation.",
  ],
  [
    "Can API usage be tracked without company access?",
    "Not reliably. The company must provide an approved integration, webhook, SDK or telemetry connection. Missing telemetry is shown as not connected, never as zero.",
  ],
  [
    "Does GitHub activity prove a developer built a product?",
    "No. GitHub activity provides evidence of repository activity. Project quality may require additional human review.",
  ],
  [
    "What is the difference between registrations and activated developers?",
    "A registration records interest. Activation records a qualifying product or development activity verified through an approved source.",
  ],
] as const;

const steps = [
  {
    title: "Connect your sources",
    body: "Add campaign tracking links, a signed webhook, the TypeScript SDK, an API usage connector, GitHub OAuth, a custom platform connector or a CSV import.",
  },
  {
    title: "Collect canonical events",
    body: "Every source writes to one canonical event pipeline with a source type and verification status. Simulated data is labelled and excluded from production reports.",
  },
  {
    title: "Attribute outcomes",
    body: "First-touch and last-touch attribution connect registrations, attendance, API activations and projects back to the campaign, event and ambassador that produced them.",
  },
  {
    title: "Decide with evidence",
    body: "Dashboards, leaderboards, the potential score and weekly reports show provenance on every number and say not connected when telemetry is missing.",
  },
];

const features = [
  {
    title: "Developer journey replay",
    body: "See each developer's timeline from discovery and registration to API usage, project submissions and retention.",
  },
  {
    title: "Evidence graph",
    body: "Trace every metric back to the events, reports and reviews that support it.",
  },
  {
    title: "Campaign attribution",
    body: "Compare campaign sources by registrations, attendance, verified activations and downstream projects.",
  },
  {
    title: "Ambassador potential score",
    body: "A transparent, configurable score with factor-level explanations and insufficient-data handling instead of silent zeros.",
  },
  {
    title: "Weekly reports",
    body: "Grounded JSON and a ready-to-use prompt for a Sarvam CoWork weekly report agent, with optional email delivery.",
  },
  {
    title: "Sarvam AI assistant",
    body: "Ask questions in your language, upload CSV, images, PDFs or Google Forms links, and get answers that cite the data.",
  },
];

export default function ProductPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Product", path: "/product" },
        ])}
      />
      <JsonLd data={faqJsonLd(faq)} />

      <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Product
        </p>
        <h1 className="mt-2 max-w-3xl [font-family:var(--ds-font-heading)] text-[36px] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[44px]">
          Developer Relations analytics and attribution
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
          BuildTrail connects developer campaigns, events and ambassadors to
          real developer outcomes. Every number carries its evidence, and
          missing telemetry is shown as not connected, never as zero.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/signup" className={buttonPrimary}>
            Create workspace
          </Link>
          <Link href="/integrations" className={buttonSecondary}>
            See integrations
          </Link>
        </div>
      </section>

      <MarketingSection eyebrow="How it works" title="One canonical pipeline">
        <ol className="grid gap-4 sm:grid-cols-2">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <p className="text-xs font-semibold text-ink-muted">
                Step {index + 1}
              </p>
              <h3 className="mt-1 text-base font-semibold text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </MarketingSection>

      <MarketingSection eyebrow="Features" title="Built for evidence">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-xl border border-border bg-surface p-5"
            >
              <h3 className="text-base font-semibold text-ink">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {feature.body}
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
            Measure what your developer programmes actually produce
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-muted">
            Start with a workspace, connect a source and see the funnel from
            registration to verified activation.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link href="/signup" className={buttonPrimary}>
              Create workspace
            </Link>
            <Link href="/docs" className={buttonSecondary}>
              Read the docs
            </Link>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
