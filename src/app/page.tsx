import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { MeetupArt } from "@/components/landing/home-artwork";
import { DashboardPreview } from "@/components/landing/dashboard-preview";
import {
  HeroPhoto,
  MobileMenu,
  Photo,
} from "@/components/landing/landing-client";
import {
  AtlasCampaign,
  AtlasChart,
  AtlasGraph,
  AtlasIntegrations,
  AtlasPath,
  AtlasReport,
  AtlasTimeline,
  TrailArt,
  TrailIcon,
} from "@/components/landing/lazy-graphics";
import {
  Brand,
  DEMO_URL,
  Heading,
  HomeActions,
  Icon,
  Pill,
  TrailMark,
  bodyType,
  brandSoft,
  cardType,
  controlType,
  heroWrap,
  labelType,
  navLink,
  panel,
  primary,
  secondary,
  section,
  textButton,
  wrap,
} from "@/components/landing/landing-ui";

const SITE_URL =
  process.env.APP_URL || "https://devrel-attribution-engine.vercel.app";

export const metadata: Metadata = {
  title: { absolute: "BuildTrail — Sign-ups are noise. See who builds." },
  description:
    "Connect events, campaigns and ambassadors to real API usage, with evidence behind every number. BuildTrail is a DevRel attribution engine powered by Sarvam AI.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "BuildTrail — Sign-ups are noise. See who builds.",
    description:
      "Connect events, campaigns and ambassadors to real API usage, with evidence behind every number.",
    url: "/",
    type: "website",
    siteName: "BuildTrail",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "BuildTrail — Sign-ups are noise. See who builds.",
    description:
      "Connect events, campaigns and ambassadors to real API usage, with evidence behind every number.",
  },
};

const links = [
  ["Product", "#product"],
  ["How it works", "#how-it-works"],
  ["Features", "#features"],
  ["Security", "#security"],
  ["Pricing", "#pricing"],
  ["FAQ", "#faq"],
] as const;

const publicLinks = [
  ["Product", "/product"],
  ["Integrations", "/integrations"],
  ["Docs", "/docs"],
  ["Support", "/support"],
  ["Status", "/status"],
] as const;

const security = [
  [
    "Signed webhooks",
    "Every integration event is verified with HMAC-SHA256 and a replay window. Invalid or stale requests are rejected.",
  ],
  [
    "Encrypted secrets",
    "Integration secrets are encrypted at rest, shown once and never written to logs or analytics.",
  ],
  [
    "Organisation isolation",
    "Every query and mutation is scoped to your organisation, with role-based access checks on the server.",
  ],
  [
    "Audit logs",
    "Status changes, integration changes, score changes and reviews are recorded with the actor and reason.",
  ],
  [
    "Data controls",
    "Export all organisation data, delete an organisation or developer, and apply configurable retention windows.",
  ],
  [
    "Honest AI",
    "SQL and the app compute every metric. Models only explain supplied aggregates and never receive secrets or raw personal data.",
  ],
] as const;

const journey = [
  [
    "1. Connect sources",
    "Add a campaign link, webhook, API usage connector or GitHub.",
    AtlasCampaign,
  ],
  [
    "2. Track touchpoints",
    "Follow sign-ups, API keys, calls and projects.",
    AtlasTimeline,
  ],
  [
    "3. Attribute outcomes",
    "See which campaign each result came from, and why.",
    AtlasPath,
  ],
  [
    "4. Review and report",
    "Review projects and events, then export weekly reports with a person in the loop.",
    AtlasReport,
  ],
] as const;

const problems = [
  [
    "Sign-ups don't show who used your API.",
    "text-(--accent-3)",
    "M5 3h10l4 4v14H5zM15 3v5h4M8 12h5m-5 4h4m4-3 3 3m0-3-3 3",
  ],
  [
    "Activity is scattered across forms, sheets and tools.",
    "text-[color-mix(in_srgb,var(--accent-2)_18%,white)]",
    "M10 7H7a4 4 0 0 0 0 8h2m5-8h3a4 4 0 0 1 0 8h-2m-5-2 4-4M5 19l2-2m12-12-2 2",
  ],
  [
    "Budget decisions end up based on attendance.",
    "text-[color-mix(in_srgb,var(--accent-1)_10%,white)]",
    "M4 4v16h16M8 16v-3m4 3V9m4 7v-5m4 5V6",
  ],
] as const;

const features: {
  icon: string;
  name: string;
  detail: string;
  graphic: ReactNode;
  wide?: boolean;
}[] = [
  {
    icon: "link",
    name: "Attribution",
    detail: "An evidence graph you can click into.",
    graphic: <AtlasGraph />,
  },
  {
    icon: "analytics",
    name: "Dashboards",
    detail: "Funnel, retention and campaign comparison.",
    graphic: <AtlasChart />,
  },
  {
    icon: "reports",
    name: "CoWork weekly reports",
    detail: "Weekly drafts that a person reviews before publishing.",
    graphic: <AtlasReport />,
  },
  {
    icon: "integrations",
    name: "Integrations",
    detail: "Webhooks, API usage and GitHub.",
    graphic: <AtlasIntegrations />,
  },
  {
    icon: "events",
    name: "Events, campaigns & ambassadors",
    detail:
      "Track registrations, attendance and sources for every meetup, and review ambassador reports and scores.",
    graphic: <MeetupArt />,
  },
  {
    icon: "geography",
    name: "India geography",
    detail:
      "A state and UT map with cities and colleges from stored records, never IP addresses.",
    graphic: <TrailArt name="geography" />,
  },
  {
    icon: "copilot",
    name: "Sarvam AI copilot, voice & content",
    detail:
      "Ask in plain language, dictate notes, translate content, import documents and draft campaign content with Sarvam models. A person reviews every draft.",
    graphic: <TrailArt name="copilot" />,
    wide: true,
  },
];

const useCases = [
  [
    "/event.jpg",
    "Events",
    "see which meetups lead to verified API calls.",
    "Speaker presenting to a meetup audience",
    "object-top",
    "bg-[color-mix(in_srgb,var(--accent-3)_30%,white)]",
  ],
  [
    "/content.jpg",
    "Content",
    "give each tutorial its own tracking link.",
    "Creator recording a tutorial beside a laptop",
    "object-[40%_center]",
    "bg-[color-mix(in_srgb,var(--accent-1)_10%,white)]",
  ],
  [
    "/community.jpg",
    "Community",
    "understand what ambassadors bring in.",
    "Three attendees chatting at a meetup",
    "object-top",
    "bg-[color-mix(in_srgb,var(--accent-2)_18%,white)]",
  ],
  [
    "/docs.jpg",
    "Docs",
    "track visits from docs links to first call.",
    "Developer working at a laptop",
    "object-center",
    "bg-surface-muted",
  ],
] as const;

const result = [
  [100, "signed up"],
  [30, "made a successful call"],
  [18, "came back"],
] as const;
const shortResultLabels = ["Signed up", "API call", "Came back"] as const;

const faq = [
  [
    "Do you see developers' code or prompts?",
    "No. We only need activity events.",
  ],
  [
    "Is a sign-up counted as activation?",
    "No. Activation needs a qualifying action, such as a successful API call.",
  ],
  [
    "What if a source isn't connected?",
    'It shows "Not connected", never zero.',
  ],
  [
    "Does GitHub activity prove someone built a product?",
    "No. It is supporting evidence.",
  ],
  [
    "How does the Sarvam AI copilot work?",
    "Sarvam models explain the numbers and draft content. SQL and the app compute every metric, and every answer shows its evidence and caveats.",
  ],
  [
    "Is demo data mixed with real records?",
    "No. Demo data is labelled everywhere and excluded from production reports.",
  ],
  [
    "How do I connect my API?",
    "Create an integration, copy the endpoint and secret, and send signed events from your backend or the TypeScript SDK.",
  ],
  [
    "Where is my data stored?",
    "In a managed PostgreSQL database. Every record is scoped to your organisation.",
  ],
  [
    "How is my data protected?",
    "Only signed integration events count as verified. API keys, prompts and raw request bodies are never accepted.",
  ],
  [
    "What does the demo video show?",
    "A walkthrough of the workspace: campaigns, integrations, the developer funnel and the Sarvam AI assistant.",
  ],
] as const;

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faq.map(([question, answer]) => ({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  })),
};

const softwareJsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "BuildTrail",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  description:
    "DevRel attribution engine that connects campaigns, events and ambassadors to verified developer outcomes.",
  url: SITE_URL,
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
};

export default function HomePage() {
  return (
    <div
      className={`min-h-screen bg-surface-muted font-sans text-ink ${bodyType}`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-contrast"
      >
        Skip to content
      </a>
      <header className="relative border-b border-border bg-surface">
        <div
          className={`${heroWrap} flex min-h-16 flex-wrap items-center gap-x-5 gap-y-1 py-2 lg:gap-x-8`}
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl [font-family:var(--ds-font-heading)] text-[18px] leading-[1.4] font-semibold text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <Image
              src="/favicon.png"
              alt=""
              width={32}
              height={32}
              className="size-8 rounded-lg"
            />
            BuildTrail
          </Link>
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-x-6 lg:flex"
          >
            {links.map(([name, hash]) => (
              <a
                key={hash}
                href={hash}
                className={`${navLink} ${controlType}`}
              >
                {name}
              </a>
            ))}
          </nav>
          <div className="hidden flex-wrap items-center gap-x-4 gap-y-2 sm:ml-auto lg:flex">
            <Link href="/login" className={`${textButton} ${controlType}`}>
              Sign in
            </Link>
            <a
              href={DEMO_URL}
              target="_blank"
              rel="noreferrer"
              className={`${textButton} ${controlType}`}
            >
              <Icon name="play" size={16} tone="brand" />
              Watch demo
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <Link href="/signup" className={`${primary} ${controlType}`}>
              Create workspace
            </Link>
          </div>
          <MobileMenu links={links} />
        </div>
      </header>
      <main id="main-content">
        <section
          aria-labelledby="hero-heading"
          className="mx-auto grid max-w-[1440px] lg:min-h-[764px] lg:grid-cols-2"
        >
          <div className="min-w-0 px-5 pt-18 pb-8 sm:px-8 lg:pr-8 lg:pl-[7.5%]">
            <div className="max-w-[540px]">
              <h1
                id="hero-heading"
                className="text-[48px] leading-[1.1] font-semibold tracking-[-0.045em]"
              >
                Sign-ups are noise. See who builds.
              </h1>
              <p className="mt-8 max-w-prose text-ink-muted">
                Connect events, campaigns and ambassadors to real API usage,
                with evidence behind every number.
              </p>
              <HomeActions className="mt-8" />
              <p
                className={`mt-8 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-muted lg:mt-24 ${labelType}`}
              >
                <strong className="font-semibold text-ink">Built for</strong>{" "}
                <span>DevRel managers</span>
                <span aria-hidden="true">·</span>
                <span>Developer advocates</span>
                <span aria-hidden="true">·</span>
                <span>Hackathon organisers</span>
                <span aria-hidden="true">·</span>
                <span>Community managers</span>
                <span aria-hidden="true">·</span>
                <span>Ambassadors</span>
              </p>
            </div>
          </div>
          <HeroPhoto />
        </section>

        <section
          id="product"
          aria-labelledby="problem-heading"
          className={`${section} scroll-mt-4 bg-surface`}
        >
          <div className={wrap}>
            <div className="grid items-end gap-4 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
              <div>
                <p
                  className={`mb-3 inline-flex rounded-full px-3 py-1 font-semibold ${brandSoft} ${labelType}`}
                >
                  The problem
                </p>
                <Heading
                  id="problem-heading"
                  title="DevRel impact is hard to prove"
                />
              </div>
              <p className="max-w-md text-ink-muted">
                BuildTrail shows DevRel teams which events and communities bring
                developers who actually build.
              </p>
            </div>

            <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
              <article className="grid min-w-0 overflow-hidden rounded-(--ds-radius-panel) bg-[#171a3d] text-(--ds-surface) lg:grid-cols-[minmax(0,43fr)_minmax(0,57fr)]">
                <Photo
                  filename="/problem.jpg"
                  alt="Meetup organizer checking attendance on a laptop"
                  className="aspect-[4/3] lg:aspect-auto"
                  sizes="(min-width: 1024px) 30vw, 100vw"
                />
                <div className="flex flex-col items-start justify-center p-5 sm:p-7 xl:p-8">
                  <h3 className={cardType}>500 attended. Who built?</h3>
                  <ul className="mt-4 space-y-3 text-[color-mix(in_srgb,var(--ds-surface)_90%,transparent)]">
                    {problems.map(([item, color, path]) => (
                      <li className="flex items-start gap-3" key={item}>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          className={`mt-0.5 size-5 shrink-0 ${color}`}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d={path} />
                        </svg>
                        {item}
                      </li>
                    ))}
                  </ul>
                  <a
                    href="#how-it-works"
                    className={`${secondary} ${controlType} mt-6 focus-visible:outline-(--ds-surface)`}
                  >
                    See how it works <Icon name="arrow" size={20} />
                  </a>
                </div>
              </article>

              <div className="grid min-w-0 gap-4 lg:grid-rows-2">
                <article className="flex flex-col justify-center rounded-(--ds-radius-panel) bg-surface-muted p-5 xl:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className={cardType}>Proof over attendance</h3>
                    <Pill tone="neutral">Illustrative</Pill>
                  </div>
                  <p className="mt-2 text-ink-muted">
                    See which campaigns led to real API use.
                  </p>
                  <dl className="mt-4 space-y-2">
                    {(
                      [
                        ["Attendance", 500],
                        ["Verified API calls", 30],
                        ["Verified projects", 12],
                      ] as const
                    ).map(([label, value]) => (
                      <div
                        key={label}
                        className="flex items-center justify-between gap-3 border-t border-border pt-2 text-sm"
                      >
                        <dt className="text-ink-muted">{label}</dt>
                        <dd className="[font-family:var(--ds-font-heading)] font-semibold">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </article>
                <div className="flex flex-col justify-center rounded-(--ds-radius-panel) bg-(--accent-3) p-5 text-ink xl:p-7">
                  <Pill tone="outline">Illustrative</Pill>
                  <dl
                    aria-label="Illustrative results"
                    className="mt-4 grid grid-cols-[1.15fr_1fr_1fr] gap-2"
                  >
                    {result.map(([value], i) => (
                      <div
                        key={value}
                        className="flex min-w-0 flex-col-reverse justify-end gap-1"
                      >
                        <dt className={labelType}>{shortResultLabels[i]}</dt>
                        <dd className="[font-family:var(--ds-font-heading)] text-[48px] leading-none font-semibold tracking-tight">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="journey-heading"
          className={`scroll-mt-4 bg-surface ${section}`}
        >
          <TrailMark />
          <div className={wrap}>
            <Heading
              id="journey-heading"
              title="How it works"
              subtitle="From the first touchpoint to a verified outcome, in four steps."
            />
            <ol className="relative mt-8 grid gap-8 md:grid-cols-2 md:gap-6 lg:grid-cols-4">
              <li
                aria-hidden="true"
                className="pointer-events-none absolute top-6 right-[12%] left-[12%] hidden border-t-2 border-dotted border-[color-mix(in_srgb,var(--accent-1)_45%,transparent)] lg:block"
              />
              {journey.map(([name, line, Graphic], i) => (
                <li
                  key={name}
                  className="relative flex min-w-0 flex-col items-start md:items-center md:text-center"
                >
                  <span
                    aria-hidden="true"
                    className="relative inline-flex min-h-12 items-center bg-surface pr-4 [font-family:var(--ds-font-heading)] text-[32px] leading-[1.2] font-semibold text-(--accent-1) md:px-4"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className={`mt-3 ${cardType}`}>
                    <span className="sr-only">{i + 1}. </span>
                    {name.slice(3)}
                    <span className="sr-only">:</span>
                  </h3>
                  <p className="mt-2 min-h-11 text-ink-muted">{line}</p>
                  <div className="mt-4 w-full flex-1 rounded-(--ds-radius-panel) bg-surface-muted md:mt-5">
                    <Graphic />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          id="dashboard-preview"
          aria-labelledby="dashboard-preview-heading"
          className={`${section} scroll-mt-4 bg-surface`}
        >
          <TrailMark />
          <div className={wrap}>
            <Heading
              id="dashboard-preview-heading"
              title="See the dashboard before you sign up"
              subtitle="A rendered preview of the Overview workspace with example data. Every number in your workspace comes from stored records."
            />
            <div className="mt-8">
              <DashboardPreview />
            </div>
          </div>
        </section>

        <section aria-labelledby="connect-heading" className="relative py-16">
          <TrailMark />
          <div className={wrap}>
            <div className={`${panel} p-5 sm:p-8`}>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2
                    id="connect-heading"
                    className="max-w-2xl text-[32px] leading-[1.2] font-semibold tracking-tight"
                  >
                    Connect your API in three steps
                  </h2>
                  <p className="mt-2 max-w-2xl text-ink-muted">
                    Create an integration, send signed events from your backend
                    and see verified API keys and calls in Overview.
                  </p>
                </div>
                <HomeActions />
              </div>
              <ol className="mt-8 grid gap-4 md:grid-cols-3">
                {[
                  [
                    "1",
                    "Create an integration",
                    "Choose API usage connector, give it a name and copy the secret.",
                  ],
                  [
                    "2",
                    "Send signed events",
                    "Send api_key_created, first_api_call_succeeded and api_call_succeeded from your backend.",
                  ],
                  [
                    "3",
                    "See verified numbers",
                    "Open Overview to see API keys created and API calls. Missing telemetry shows Not connected.",
                  ],
                ].map(([number, title, description]) => (
                  <li key={number} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft font-heading text-sm font-semibold text-indigo"
                    >
                      {number}
                    </span>
                    <div className="min-w-0">
                      <h3 className={cardType}>{title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                        {description}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section
          id="features"
          aria-labelledby="features-heading"
          className="relative scroll-mt-4 py-16"
        >
          <TrailMark />
          <div className={wrap}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Heading id="features-heading" title="Features" />
              <Pill>Illustrative</Pill>
            </div>
            <p className="mt-2 max-w-2xl text-ink-muted">
              Everything you need to connect activity to outcomes.
            </p>
            <div className="mt-8 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {features.map((feature) => (
                <article
                  key={feature.name}
                  className={`${panel} flex min-w-0 flex-col p-4 ${
                    feature.wide ? "lg:col-span-2 xl:col-span-3" : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <TrailIcon name={feature.icon} />
                    <h3 className={cardType}>
                      {feature.name}
                      <span className="sr-only">:</span>
                    </h3>
                  </div>
                  <p className="mt-1 text-ink-muted">{feature.detail}</p>
                  <div className="mt-6 flex min-w-0 flex-1 items-center rounded-xl bg-surface-muted p-2 lg:min-h-[220px]">
                    {feature.graphic}
                  </div>
                </article>
              ))}
            </div>
            <HomeActions className="mt-8" />
          </div>
        </section>

        <section
          aria-labelledby="sarvam-heading"
          className="border-y border-border bg-surface py-8"
        >
          <div className={wrap}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2
                  id="sarvam-heading"
                  className="[font-family:var(--ds-font-heading)] text-[18px] leading-[1.4] font-semibold"
                >
                  Powered by Sarvam AI
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  Every AI feature runs on Sarvam models, with a person in the
                  loop.
                </p>
              </div>
              <ul className="flex flex-wrap gap-2">
                {[
                  "Sarvam 105B",
                  "Mayura",
                  "Sarvam Vision",
                  "Saaras",
                  "Bulbul",
                  "CoWork",
                ].map((product) => (
                  <li key={product}>
                    <Pill tone="neutral">{product}</Pill>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="uses-heading"
          className={`${section} bg-surface`}
        >
          <TrailMark />
          <div className={wrap}>
            <Heading
              id="uses-heading"
              title="Use cases"
              subtitle="Where BuildTrail fits in your developer programme."
            />
            <div className="mt-8 grid gap-4 md:auto-rows-fr md:grid-cols-2 lg:grid-cols-4">
              {useCases.map(
                ([filename, name, detail, alt, position, tint]) => (
                  <article
                    key={name}
                    className={`min-w-0 overflow-hidden rounded-(--ds-radius-panel) ${tint}`}
                  >
                    <Photo
                      filename={filename}
                      alt={alt}
                      className="aspect-[4/3] w-full"
                      imageClass={position}
                      sizes="(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw"
                    />
                    <div className="p-5">
                      <h3 className={cardType}>
                        {name}
                        <span className="sr-only">:</span>
                      </h3>
                      <p className="mt-2 text-ink-muted">{detail}</p>
                    </div>
                  </article>
                ),
              )}
            </div>
            <HomeActions className="mt-8" />
          </div>
        </section>

        <section
          aria-labelledby="result-heading"
          className={`${section} bg-brand text-brand-contrast`}
        >
          <TrailMark light />
          <div
            className={`${wrap} grid items-center gap-8 md:grid-cols-2 lg:gap-12`}
          >
            <div className="min-w-0">
              <Heading
                id="result-heading"
                title="From 100 sign-ups to real builders"
              />
              <div className="mt-8">
                <Pill tone="outline-light">Illustrative · Demo data</Pill>
                <ul className="mt-4 grid grid-cols-[1.15fr_1fr_1fr] gap-3 sm:gap-4">
                  {result.map(([value, label], i) => (
                    <li
                      key={value}
                      className="grid min-w-0 grid-rows-subgrid row-span-3"
                    >
                      <div className="relative flex items-center justify-between">
                        <span className="[font-family:var(--ds-font-heading)] text-[48px] leading-none font-semibold tracking-tight">
                          {value}
                        </span>
                        {i < result.length - 1 && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1/2 left-full -translate-x-1/4 -translate-y-1/2 opacity-75"
                          >
                            <Icon name="arrow" size={16} tone="filled" />
                          </span>
                        )}
                      </div>
                      <p className={labelType}>{label}</p>
                      <div
                        aria-hidden="true"
                        className="h-1 rounded-full bg-[color-mix(in_srgb,var(--ds-surface)_30%,transparent)]"
                      >
                        <div
                          className="h-full rounded-full bg-(--ds-surface)"
                          style={{ width: `${value}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
                <p
                  className={`mt-4 max-w-md text-[color-mix(in_srgb,var(--ds-surface)_85%,transparent)] ${labelType}`}
                >
                  Illustrative demo data: 100 developers signed up, 30 made a
                  successful API call and 18 came back.
                </p>
                <HomeActions className="mt-8" tone="light" />
              </div>
            </div>
            <Photo
              filename="/results-meetup.jpg"
              alt="Meetup attendees collaborating around a laptop"
              className="aspect-[4/3] rounded-(--ds-radius-panel)"
              imageClass="object-center"
            />
          </div>
        </section>

        <section
          id="security"
          aria-labelledby="security-heading"
          className={`${section} scroll-mt-4`}
        >
          <TrailMark />
          <div className={wrap}>
            <Heading
              id="security-heading"
              title="Security built into every record"
              subtitle="The same controls protect every workspace, from webhook signatures to data deletion."
            />
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {security.map(([name, detail]) => (
                <article key={name} className={`${panel} p-5`}>
                  <h3 className={cardType}>{name}</h3>
                  <p className={`mt-2 text-ink-muted ${bodyType}`}>{detail}</p>
                </article>
              ))}
            </div>
            <p className="mt-6 text-sm text-ink-muted">
              Read the details in the{" "}
              <Link
                href="/docs"
                className="font-semibold text-(--accent-1) underline"
              >
                documentation
              </Link>{" "}
              and the{" "}
              <Link
                href="/integrations"
                className="font-semibold text-(--accent-1) underline"
              >
                integrations guide
              </Link>
              .
            </p>
          </div>
        </section>

        <section
          id="pricing"
          aria-labelledby="pricing-heading"
          className={`${section} scroll-mt-4 bg-surface`}
        >
          <TrailMark />
          <div className={wrap}>
            <div className="relative mx-auto grid max-w-3xl rounded-(--ds-radius-panel) bg-[color-mix(in_srgb,var(--accent-3)_30%,white)] [box-shadow:var(--ds-shadow-panel)] sm:grid-cols-[1fr_auto]">
              <span
                aria-hidden="true"
                className="absolute top-1/2 -left-2 size-4 -translate-y-1/2 rounded-full bg-surface"
              />
              <span
                aria-hidden="true"
                className="absolute top-1/2 -right-2 size-4 -translate-y-1/2 rounded-full bg-surface"
              />
              <div className="p-7 sm:p-9">
                <Heading id="pricing-heading" title="Early access" />
                <p className="mt-8 text-ink-muted">
                  Free during early access. Paid plans later.
                </p>
              </div>
              <div className="flex items-center border-t-2 border-dashed border-[color-mix(in_srgb,var(--ds-gold)_35%,transparent)] px-7 py-6 sm:border-t-0 sm:border-l-2">
                <Link href="/signup" className={`${primary} ${controlType}`}>
                  Create workspace{" "}
                  <Icon name="arrow" size={16} tone="filled" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section
          id="faq"
          aria-labelledby="faq-heading"
          className={`${section} scroll-mt-4`}
        >
          <TrailMark />
          <div className={`${wrap} grid gap-8 md:grid-cols-[.55fr_1.45fr]`}>
            <Heading id="faq-heading" title="FAQ" />
            <div className={`${panel} divide-y divide-border px-5 sm:px-6`}>
              {faq.map(([question, answer]) => (
                <details key={question} className="group">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-3 font-semibold focus-visible:outline-(--accent-1) [&::-webkit-details-marker]:hidden">
                    {question}
                    <span className="motion-safe:transition-transform group-open:rotate-180">
                      <Icon name="down" size={20} />
                    </span>
                  </summary>
                  <p className="pb-4 text-ink-muted">{answer}</p>
                </details>
              ))}
            </div>
          </div>
          <div className={wrap}>
            <HomeActions className="mt-8" />
          </div>
        </section>

        <section
          aria-labelledby="cta-heading"
          className={`${section} bg-[#171a3d] text-(--ds-surface)`}
        >
          <TrailMark light />
          <div
            className={`${wrap} grid items-center gap-8 md:grid-cols-[.85fr_1.15fr] lg:gap-14`}
          >
            <div className="space-y-8">
              <Heading
                id="cta-heading"
                title="Find the programmes that create builders."
              />
              <HomeActions tone="light" />
            </div>
            <Photo
              filename="/hero-meetup.webp"
              alt="Developers collaborating at a community workshop"
              className="aspect-video rounded-(--ds-radius-panel)"
              imageClass="object-[center_39%]"
            />
          </div>
        </section>
      </main>
      <footer className="border-t border-border bg-surface py-6">
        <div className={wrap}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Brand />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {links.map(([text, href]) => (
                <a
                  key={href}
                  href={href}
                  className={`${navLink} ${controlType}`}
                >
                  {text}
                </a>
              ))}
              <Link href="/login" className={`${textButton} ${controlType}`}>
                Sign in
              </Link>
              <a
                href={DEMO_URL}
                target="_blank"
                rel="noreferrer"
                className={`${textButton} ${controlType}`}
              >
                <Icon name="play" size={16} tone="brand" />
                Watch demo
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              <Link href="/signup" className={`${primary} ${controlType}`}>
                Create workspace
              </Link>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-sm text-ink-muted">
            <p>© {new Date().getFullYear()} BuildTrail. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {publicLinks.map(([text, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="hover:text-(--accent-1) hover:underline"
                >
                  {text}
                </Link>
              ))}
              <a
                href="https://github.com/arpansinhaaaa/Sarvam-DevRel-Attribution-Engine"
                target="_blank"
                rel="noreferrer"
                className="hover:text-(--accent-1) hover:underline"
              >
                GitHub
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              <span>Built with Sarvam AI</span>
            </div>
          </div>
        </div>
      </footer>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(softwareJsonLd).replace(/</g, "\\u003c"),
        }}
      />
    </div>
  );
}
