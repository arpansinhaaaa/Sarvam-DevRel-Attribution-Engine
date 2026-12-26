"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import {
  AtlasCampaign,
  AtlasChart,
  AtlasGraph,
  AtlasIntegrations,
  AtlasPath,
  AtlasReport,
  AtlasTimeline,
} from "@/components/landing/atlas-graphics";
import { MeetupArt } from "@/components/landing/home-artwork";
import {
  Brand,
  Heading,
  HomeActions,
  Icon,
  Photo,
  Pill,
  TrailMark,
  brandSoft,
  navLink,
  panel,
  primary,
  secondary,
  textButton,
} from "@/components/landing/landing-ui";
import { TrailArt, TrailIcon } from "@/components/landing/trail-illustrations";

const wrap = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12";
const heroWrap = "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[7.5%]";
const section = "relative py-18";
const bodyType = "text-[15px] leading-[1.6]";
const labelType = "text-[13px] leading-[1.6]";
const cardType =
  "[font-family:var(--ds-font-heading)] text-[18px] leading-[1.4] font-semibold";
const controlType = "text-[15px]! leading-[1.6]!";
const links = [
  ["Product", "#product"],
  ["How it works", "#how-it-works"],
  ["Pricing", "#pricing"],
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
    name: "Sarvam AI copilot, voice & translate",
    detail:
      "Ask in plain language, dictate notes and translate programme content. Answers cite evidence and caveats.",
    graphic: <TrailArt name="copilot" />,
  },
  {
    icon: "documents",
    name: "Documents & content studio",
    detail:
      "Import documents and draft campaign content with Sarvam models, with a person in the loop.",
    graphic: <TrailArt name="documents" />,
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
  [100, "acquired"],
  [30, "made a successful call"],
  [18, "came back"],
] as const;
const shortResultLabels = ["Acquired", "API call", "Came back"] as const;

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
] as const;

const floatingCard = `${panel} absolute border-[color-mix(in_srgb,var(--ds-surface)_70%,transparent)] bg-[color-mix(in_srgb,var(--ds-surface)_85%,transparent)] p-4 backdrop-blur-md sm:p-5`;

function HeroPhoto() {
  const [photoUnavailable, setPhotoUnavailable] = useState(false);
  const funnel = ["Acquired", "API call", "Repeated"].map(
    (name, i) => [name, result[i][0]] as const,
  );
  return (
    <div className="relative min-h-[344px] sm:min-h-[424px] lg:min-h-0">
      <svg aria-hidden="true" className="pointer-events-none absolute size-0">
        <defs>
          <clipPath id="home-meetup-curve" clipPathUnits="objectBoundingBox">
            <path d="M.26 0H1V.88C.93 .94 .83 .98 .70 .97C.55 .96 .52 .84 .38 .85C.24 .86 .17 .95 .07 .85C-.02 .76 .006 .64 .095 .52C.18 .40 .32 .32 .33 .20C.34 .10 .28 .06 .26 0Z" />
          </clipPath>
        </defs>
      </svg>
      <div className="absolute inset-0 overflow-hidden bg-[color-mix(in_srgb,var(--accent-1)_10%,white)] [clip-path:url(#home-meetup-curve)]">
        {photoUnavailable ? (
          <div
            className={`flex h-full items-center justify-center bg-(--ds-neutral-bg) pr-4 pl-[22%] text-ink-muted ${labelType}`}
          >
            hero-meetup.webp
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/hero-meetup.webp"
            alt="Developers sharing ideas around a table of laptops at a community workshop"
            className="size-full object-cover object-[center_42%]"
            width={1024}
            height={1280}
            fetchPriority="high"
            onError={() => setPhotoUnavailable(true)}
          />
        )}
      </div>
      <div
        className={`${floatingCard} top-[39%] left-3 hidden w-[min(300px,58%)] lg:block`}
      >
        <h2 className={cardType}>Campaign checklist</h2>
        <ul className={`mt-3 divide-y divide-border ${bodyType}`}>
          {["Add source", "Connect integration", "Send test event"].map(
            (item, i) => (
              <li key={item} className="flex items-center gap-2.5 py-2">
                <Icon
                  name={i < 2 ? "check" : "off"}
                  size={20}
                  tone={i < 2 ? "green" : "gray"}
                />
                <span>{item}</span>
                <span className="sr-only">
                  {i < 2 ? " — done" : " — pending"}
                </span>
              </li>
            ),
          )}
        </ul>
      </div>
      <div
        className={`${floatingCard} top-[16%] right-[7%] hidden w-[min(250px,46%)] lg:block`}
      >
        <p
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${brandSoft} ${labelType}`}
        >
          <Icon name="campaigns" size={14} tone="brand" /> Workshop
        </p>
        <div className="mt-2 flex items-center gap-3">
          <h2 className={cardType}>Build with Atlas</h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/atlas-demo-qr.svg"
            alt="Sample QR code for the Atlas campaign link"
            width={40}
            height={40}
            className="size-10 shrink-0"
          />
        </div>
      </div>
      <div
        className={`${floatingCard} right-5 bottom-8 w-[min(340px,calc(100%-2.5rem))] lg:right-[7%]`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={cardType}>Developer funnel</h2>
          <span
            className={`rounded-full px-2 py-1 font-semibold ${brandSoft} ${labelType}`}
          >
            Illustrative
          </span>
        </div>
        <dl className="mt-3 space-y-2">
          {funnel.map(([label, value]) => (
            <div key={label}>
              <div
                className={`flex items-center justify-between gap-2 ${labelType}`}
              >
                <dt className="text-ink-muted">{label}</dt>
                <dd className="[font-family:var(--ds-font-heading)] font-semibold">
                  {value}
                </dd>
              </div>
              <div
                aria-hidden="true"
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--accent-1)_10%,white)]"
              >
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${value}%` }}
                />
              </div>
            </div>
          ))}
        </dl>
        <p className={`mt-3 text-ink-muted ${labelType}`}>
          Demo data · not connected sources show Not connected.
        </p>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div
      className={`min-h-screen bg-surface-muted font-sans text-ink ${bodyType}`}
    >
      <header className="border-b border-border bg-surface">
        <div
          className={`${heroWrap} flex min-h-16 flex-wrap items-center gap-x-5 gap-y-1 py-2 lg:gap-x-8`}
        >
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl [font-family:var(--ds-font-heading)] text-[18px] leading-[1.4] font-semibold text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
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
            className="order-last flex w-full flex-wrap items-center gap-x-4 gap-y-1 lg:order-none lg:w-auto lg:gap-x-6"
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
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:ml-auto">
            <Link href="/login" className={`${textButton} ${controlType}`}>
              Sign in
            </Link>
            <a
              href="https://drive.google.com/file/d/1LhDiVpeUNh7fU665Cg0vY-aCXtzSjlIV/view?usp=sharing"
              target="_blank"
              rel="noreferrer"
              className={`${textButton} ${controlType}`}
            >
              Open demo
            </a>
            <Link href="/signup" className={`${primary} ${controlType}`}>
              Create workspace
            </Link>
          </div>
        </div>
      </header>
      <main>
        <section
          aria-labelledby="hero-heading"
          className="mx-auto grid max-w-[1920px] lg:min-h-[764px] lg:grid-cols-2"
        >
          <div className="min-w-0 px-5 pt-18 pb-8 sm:px-8 lg:pr-8 lg:pl-[15%]">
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
                  <h3 className={cardType}>Proof over attendance</h3>
                  <p className="mt-2 text-ink-muted">
                    See which campaigns led to real API use.
                  </p>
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
            <Heading id="journey-heading" title="How it works" />
            <ol className="relative mt-8 grid gap-8 md:grid-cols-3 md:gap-6">
              <li
                aria-hidden="true"
                className="pointer-events-none absolute top-6 right-[17%] left-[17%] hidden border-t-2 border-dotted border-[color-mix(in_srgb,var(--accent-1)_45%,transparent)] md:block"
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
            <div className="mt-8 grid gap-4 lg:grid-cols-2">
              {features.map((feature) => (
                <article
                  key={feature.name}
                  className={`${panel} flex min-w-0 flex-col p-4`}
                >
                  <div
                    className={
                      feature.name === "Dashboards"
                        ? "flex flex-col items-start gap-1"
                        : "flex items-center gap-2"
                    }
                  >
                    <TrailIcon name={feature.icon} />
                    <h3 className={cardType}>
                      {feature.name}
                      <span className="sr-only">:</span>
                    </h3>
                  </div>
                  <p className="mt-1 text-ink-muted">{feature.detail}</p>
                  <div
                    className={`flex min-w-0 flex-1 items-center rounded-xl bg-surface-muted p-2 lg:min-h-[220px] ${
                      feature.name === "Dashboards" ? "mt-4" : "mt-6"
                    }`}
                  >
                    {feature.graphic}
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section
          aria-labelledby="uses-heading"
          className={`${section} bg-surface`}
        >
          <TrailMark />
          <div className={wrap}>
            <Heading id="uses-heading" title="Use cases" />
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
                  Free during the preview.
                </p>
              </div>
              <div className="flex items-center border-t-2 border-dashed border-[color-mix(in_srgb,var(--ds-gold)_35%,transparent)] px-7 py-6 sm:border-t-0 sm:border-l-2">
                <button
                  type="button"
                  disabled
                  className={`${secondary} ${controlType} disabled:cursor-not-allowed disabled:bg-surface disabled:text-ink-muted`}
                >
                  Coming soon
                </button>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="faq-heading" className={section}>
          <TrailMark />
          <div
            className={`${wrap} grid gap-8 md:grid-cols-[.55fr_1.45fr]`}
          >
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
              <HomeActions className="[&>a:focus-visible]:outline-(--ds-surface)" />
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
      <footer className="border-t border-border bg-surface py-4">
        <div
          className={`${wrap} flex flex-wrap items-center justify-between gap-2`}
        >
          <Brand />
          <div className="flex flex-wrap items-center gap-x-5">
            {links.map(([text, href]) => (
              <a key={href} href={href} className={`${navLink} ${controlType}`}>
                {text}
              </a>
            ))}
            <Link href="/login" className={`${textButton} ${controlType}`}>
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
