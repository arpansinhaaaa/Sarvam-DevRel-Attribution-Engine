"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  brandSoft,
  chartSoft,
  highlightSoft,
  neutralSoft,
  successSoft,
} from "./landing-ui";

const campaignUrl = "https://example.com/atlas";
const label = "text-[13px] leading-[1.4]";
const body = "text-[15px] leading-[1.6]";
const title = "[font-family:var(--ds-font-heading)] text-[18px] leading-[1.4] font-semibold";
const card =
  "rounded-(--ds-radius-control) border border-border bg-surface [box-shadow:var(--ds-shadow-elevated)]";
const lift =
  "motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 motion-safe:focus-within:-translate-y-0.5";
const tones = {
  brand: brandSoft,
  pink: chartSoft,
  yellow: highlightSoft,
  success: successSoft,
  neutral: neutralSoft,
};

function Tag({
  children,
  tone = "brand",
}: {
  children: ReactNode;
  tone?: keyof typeof tones;
}) {
  return (
    <span
      className={`inline-flex w-fit items-center rounded-full px-2 py-1 font-semibold ${tones[tone]} ${label}`}
    >
      {children}
    </span>
  );
}

function Avatar({
  initials,
  tone = "brand",
}: {
  initials: string;
  tone?: keyof typeof tones;
}) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-8 shrink-0 place-items-center rounded-full font-semibold ${tones[tone]} ${label}`}
    >
      {initials}
    </span>
  );
}

function Graphic({
  children,
  name,
  feature = false,
}: {
  children: ReactNode;
  name: string;
  feature?: boolean;
}) {
  return (
    <figure
      aria-label={name}
      className={`@container w-full min-w-0 p-2.5 text-left text-ink sm:p-3 ${
        feature ? "flex flex-col" : ""
      }`}
    >
      {!feature && (
        <figcaption className="mb-2 flex justify-end">
          <Tag tone="neutral">Illustrative</Tag>
        </figcaption>
      )}
      {children}
    </figure>
  );
}

function Trail({
  paths,
  viewBox,
  className = "",
}: {
  paths: readonly string[];
  viewBox: string;
  className?: string;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const id = useId();
  const [, , width, height] = viewBox.split(" ").map(Number);
  const [draw, setDraw] = useState(false);
  useEffect(() => {
    if (!svg.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setDraw(true);
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(svg.current);
    return () => observer.disconnect();
  }, []);

  return (
    <svg
      aria-hidden="true"
      ref={svg}
      viewBox={viewBox}
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-0 size-full overflow-visible ${className}`}
      fill="none"
    >
      <defs>
        <mask
          id={id}
          maskUnits="userSpaceOnUse"
          x="-12"
          y="-12"
          width={width + 24}
          height={height + 24}
        >
          {paths.map((path) => (
            <path
              key={path}
              d={path}
              stroke="white"
              strokeWidth="12"
              pathLength="1"
              strokeDasharray="1"
              className={
                draw
                  ? "motion-safe:animate-[atlas-trail-draw_850ms_ease-out_both]"
                  : undefined
              }
            />
          ))}
        </mask>
      </defs>
      <g mask={`url(#${id})`} strokeLinecap="round">
        {paths.map((path) => (
          <path
            key={path}
            d={path}
            vectorEffect="non-scaling-stroke"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="1 5"
          />
        ))}
      </g>
    </svg>
  );
}

const glyphs = {
  webhook:
    "M8 7a4 4 0 1 1 4 4H8m8 1a4 4 0 1 1-4 4v-4m-4 4a4 4 0 1 1-4-4h4",
  api: "M8 7l-5 5 5 5m8-10 5 5-5 5m-3-13-2 16",
  git: "M6 6v12m12-12v3a3 3 0 0 1-3 3H6m0-9a2 2 0 1 0 0 4 2 2 0 0 0 0-4m0 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4M18 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  trail: "M3 17c4-9 8 1 12-6l5-6m-5 0h5v5",
  document: "M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6",
};

function Glyph({ name }: { name: keyof typeof glyphs }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-[18px] shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={glyphs[name]} />
    </svg>
  );
}

export function AtlasCampaign() {
  const input = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState("");
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(campaignUrl);
      setFeedback("Link copied.");
    } catch {
      input.current?.focus();
      input.current?.select();
      setFeedback("Link selected. Copy it from the field.");
    }
  }

  return (
    <Graphic name="API Quickstart Launch campaign">
      <div className={`${card} ${lift} relative z-10 p-3`}>
        <div className="flex items-center gap-2">
          <Avatar initials="BA" />
          <div className="min-w-0">
            <p className={`font-semibold text-(--accent-1) ${label}`}>
              Workshop campaign
            </p>
            <p className={title}>API Quickstart Launch</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-(--ds-radius-control) bg-surface-muted px-2">
          <input
            ref={input}
            readOnly
            value="example.com/atlas"
            aria-label="Atlas campaign link"
            className={`min-h-11 min-w-0 flex-1 basis-28 rounded-sm bg-transparent text-(--accent-1) ${label}`}
          />
          <button
            type="button"
            onClick={copyLink}
            className={`min-h-11 min-w-11 rounded-md px-2 font-semibold text-(--accent-1) hover:bg-[color-mix(in_srgb,var(--accent-1)_10%,white)] ${label}`}
          >
            Copy
          </button>
        </div>
        <p
          className={`${feedback ? "mt-1" : "sr-only"} text-ink-muted ${label}`}
          role="status"
        >
          {feedback}
        </p>
      </div>
      <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2">
        <Trail
          viewBox="0 0 220 64"
          paths={["M160 0v15q0 14-17 14H40q-14 0-14 18v13"]}
          className="text-(--accent-1)"
        />
        <div className="relative flex flex-1 flex-wrap gap-1">
          <Tag>Webhook</Tag>
          <Tag tone="pink">API usage</Tag>
          <Tag tone="yellow">GitHub</Tag>
        </div>
        <div
          className={`${card} ${lift} relative flex rotate-2 items-center gap-1 px-1.5 py-1`}
        >
          <img
            src="/atlas-demo-qr.svg"
            alt="Sample QR code for the Atlas campaign link"
            width="44"
            height="44"
            loading="lazy"
            decoding="async"
            className="size-11"
          />
          <span className={label}>QR poster</span>
        </div>
      </div>
    </Graphic>
  );
}

const timeline = [
  ["Signed up", "10:04"],
  ["API key created", "10:13"],
  ["First successful call", "10:18"],
  ["Came back", "Next day"],
] as const;

export function AtlasTimeline() {
  return (
    <Graphic name="D-102 activity timeline">
      <div className={`${card} ${lift} relative px-3 py-3`}>
        <div className="flex items-center gap-2">
          <Avatar initials="D" tone="pink" />
          <div>
            <p className={`font-semibold text-(--accent-1) ${label}`}>
              Developer timeline
            </p>
            <p className={title}>D-102</p>
          </div>
        </div>
        <div className="relative mt-3">
          <Trail
            viewBox="0 0 12 100"
            paths={["M6 2v96"]}
            className="!left-0 !w-4 text-(--accent-1)"
          />
          <ol className="relative space-y-1.5">
            {timeline.map(([event, when], i) => (
              <li key={event} className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`ml-1 size-2 shrink-0 rounded-full ring-2 ring-surface ${
                    i === 2 ? "bg-(--accent-2)" : "bg-brand"
                  }`}
                />
                <div
                  className={`flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-2 rounded-lg px-2 py-1.5 ${
                    i === 2
                      ? "bg-[color-mix(in_srgb,var(--accent-2)_18%,white)]"
                      : "bg-surface"
                  }`}
                >
                  <span className={`font-medium ${body}`}>{event}</span>
                  <span className={`shrink-0 text-ink-muted ${label}`}>
                    {when}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Graphic>
  );
}

const evidencePath = [
  ["BA", "API Quickstart Launch"],
  ["QR", "QR poster"],
  ["D", "D-102"],
  ["API", "API call"],
] as const;

export function AtlasPath() {
  return (
    <Graphic name="Workshop to API call evidence path">
      <div className="relative">
        <Trail
          viewBox="0 0 220 144"
          paths={["M28 10v30q0 12 13 12h12v32q0 12-12 12H28v38"]}
          className="text-(--accent-1)"
        />
        <ol className="relative space-y-1.5">
          {evidencePath.map(([initials, node], i) => (
            <li
              key={node}
              className={`${card} ${lift} ${
                i % 2 ? "ml-5 rotate-1" : "mr-5 -rotate-1"
              } flex items-center gap-2 px-2 py-1`}
            >
              <Avatar initials={initials} tone={i === 3 ? "pink" : "brand"} />
              <span className={`font-medium ${body}`}>{node}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-3 flex justify-end">
        <Tag tone="success">✓ Integration verified</Tag>
      </div>
    </Graphic>
  );
}

const graphNodes = [
  ["BA", "Workshop", "API Quickstart Launch", "brand"],
  ["QR", "Source", "QR poster", "yellow"],
  ["D", "Developer", "D-102", "brand"],
  ["API", "API call", "GET /v1/projects", "pink"],
  ["GH", "Repository", "atlas-starter", "neutral"],
] as const;

export function AtlasGraph() {
  const [open, setOpen] = useState(true);
  const details = useId();
  return (
    <Graphic name="Atlas attribution evidence graph" feature>
      <div className="relative flex flex-1">
        <Trail
          viewBox="0 0 300 180"
          paths={["M68 30H232L150 90", "M150 90l85 60"]}
          className="text-(--accent-1) @[22rem]:hidden"
        />
        <Trail
          viewBox="0 0 300 180"
          paths={["M150 90l-85 60"]}
          className="text-(--accent-2) @[22rem]:hidden"
        />
        <Trail
          viewBox="0 0 300 120"
          paths={["M50 29H250v64"]}
          className="hidden text-(--accent-1) @[22rem]:block"
        />
        <Trail
          viewBox="0 0 300 120"
          paths={["M250 29C250 78 151 91 50 91"]}
          className="hidden text-(--accent-2) @[22rem]:block"
        />
        <div className="relative grid w-full grid-cols-2 items-center gap-x-4 gap-y-4 @[22rem]:grid-cols-3 @[22rem]:grid-rows-2 @[22rem]:gap-x-3 @[22rem]:gap-y-2">
          {graphNodes.map(([initials, kind, value, tone], i) => {
            const content = (
              <span className="min-w-0">
                <span
                  className={`flex items-center gap-1.5 font-semibold text-ink-muted ${label}`}
                >
                  <span className="hidden @[22rem]:inline-flex [&>span]:size-6">
                    <Avatar initials={initials} tone={tone} />
                  </span>
                  {kind}
                </span>
                <span className={`block wrap-anywhere font-semibold ${body}`}>
                  {value}
                </span>
              </span>
            );
            const node = `${card} ${lift} flex min-h-14 min-w-0 items-center px-2 py-1`;
            return i === 3 ? (
              <button
                type="button"
                key={kind}
                className={`${node} w-full rotate-1 border-(--accent-2) bg-[color-mix(in_srgb,var(--accent-2)_18%,white)] text-left`}
                aria-expanded={open}
                aria-controls={details}
                onClick={() => setOpen(!open)}
              >
                {content}
              </button>
            ) : (
              <div
                key={kind}
                className={`${node} ${
                  i === 2
                    ? "col-span-2 mx-auto w-[53%] @[22rem]:col-span-1 @[22rem]:w-full"
                    : i === 0
                      ? "-rotate-1"
                      : i === 1
                        ? "rotate-1"
                        : "@[22rem]:col-start-3"
                }`}
              >
                {content}
              </div>
            );
          })}
        </div>
      </div>
      <div
        id={details}
        hidden={!open}
        className={`${card} relative mt-2 border-(--accent-2) px-3 py-2`}
      >
        <span
          aria-hidden="true"
          className="absolute -top-1.5 left-7 size-2.5 rotate-45 border-t border-l border-(--accent-2) bg-surface"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tag tone="pink">Linked evidence</Tag>
          <p className={`font-semibold text-ink-muted ${label}`}>
            Workshop day · 10:18
          </p>
        </div>
        <p className={`mt-1.5 ${body}`}>
          D-102’s first successful API call matched the workshop’s QR sign-up.
        </p>
      </div>
    </Graphic>
  );
}

const comparison = [
  { stage: "Acquired", workshop: 100, tutorial: 60 },
  { stage: "API call", workshop: 30, tutorial: 12 },
] as const;

export function AtlasChart() {
  return (
    <Graphic name="Workshop and Tutorial comparison" feature>
      <div className={`${card} ${lift} flex flex-1 flex-col p-2.5`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <p className={`font-semibold ${body}`}>Developers</p>
          <div className="flex flex-wrap gap-x-2 gap-y-1">
            {[
              ["Workshop", "bg-brand"],
              ["Tutorial", "bg-(--accent-2)"],
            ].map(([name, color]) => (
              <span
                key={name}
                className={`inline-flex items-center gap-1 ${label}`}
              >
                <span
                  aria-hidden="true"
                  className={`size-2 rounded-sm ${color}`}
                />
                {name}
              </span>
            ))}
          </div>
        </div>
        <div
          aria-hidden="true"
          className="mt-2 grid flex-1 grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] grid-rows-[minmax(6rem,1fr)_auto] gap-x-1.5"
        >
          <div
            className={`flex flex-col justify-between text-right text-ink-muted ${label}`}
          >
            <span>100</span>
            <span>50</span>
            <span>0</span>
          </div>
          <div className="relative col-span-2 grid grid-cols-2">
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between border-l border-border">
              {[100, 50, 0].map((value) => (
                <span
                  key={value}
                  className="border-t border-dotted border-border"
                />
              ))}
            </div>
            {comparison.map(({ stage, workshop, tutorial }) => (
              <div
                key={stage}
                className="relative flex h-full items-end justify-center gap-1 px-1"
              >
                <span
                  style={{ height: `${workshop}%` }}
                  className="w-1/3 rounded-t-sm bg-brand"
                />
                <span
                  style={{ height: `${tutorial}%` }}
                  className="w-1/3 rounded-t-sm bg-(--accent-2)"
                />
              </div>
            ))}
          </div>
          {comparison.map(({ stage }, i) => (
            <span
              key={stage}
              className={`mt-1.5 text-center ${label} ${
                i === 0 ? "col-start-2" : ""
              }`}
            >
              {stage}
            </span>
          ))}
        </div>
        <p aria-hidden="true" className={`mt-1 text-center text-ink-muted ${label}`}>
          Funnel stage
        </p>
        <p className="sr-only">
          Workshop: 100 acquired, 30 made an API call. Tutorial: 60 acquired, 12
          made an API call.
        </p>
      </div>
    </Graphic>
  );
}

export function AtlasReport() {
  return (
    <Graphic name="Atlas weekly report draft" feature>
      <div className="relative flex flex-1 flex-col pb-1">
        <div
          aria-hidden="true"
          className="absolute inset-x-2 inset-y-1 rotate-2 rounded-(--ds-radius-control) border border-border bg-[color-mix(in_srgb,var(--accent-1)_10%,white)]"
        />
        <div
          className={`${card} ${lift} relative flex flex-1 flex-col justify-center p-2.5`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              className={`flex items-center gap-1.5 font-semibold text-(--accent-1) ${label}`}
            >
              <Glyph name="document" />
              Weekly report
            </div>
            <Tag tone="yellow">Needs review</Tag>
          </div>
          <p className={`mt-2 ${title}`}>API Quickstart Launch</p>
          <ul className={`mt-1.5 border-t border-border pt-1.5 ${body}`}>
            <li>100 developers signed up.</li>
            <li>30 made an API call.</li>
            <li>18 came back.</li>
          </ul>
        </div>
      </div>
    </Graphic>
  );
}

const integrations = [
  [
    "Webhook",
    "webhook",
    "brand",
    "col-span-2 col-start-2 row-start-1 @[24rem]:col-span-1 @[24rem]:col-start-1",
  ],
  [
    "BuildTrail",
    "trail",
    "brand",
    "col-span-2 col-start-2 row-start-2 border-brand bg-[color-mix(in_srgb,var(--accent-1)_10%,white)]! @[24rem]:col-span-1",
  ],
  [
    "API usage",
    "api",
    "pink",
    "col-span-2 col-start-1 row-start-3 @[24rem]:col-span-1 @[24rem]:col-start-2",
  ],
  [
    "GitHub",
    "git",
    "yellow",
    "col-span-2 col-start-3 row-start-3 @[24rem]:col-span-1 @[24rem]:row-start-1",
  ],
] as const;

export function AtlasIntegrations() {
  return (
    <Graphic name="Atlas integrations connected to BuildTrail" feature>
      <div className="relative grid flex-1 grid-cols-4 grid-rows-3 items-center gap-x-3 gap-y-2 @[24rem]:grid-cols-3 @[24rem]:gap-x-5">
        <Trail
          viewBox="0 0 120 120"
          paths={["M60 20v40m0 0L30 100m30-40 30 40"]}
          className="text-(--accent-1) @[24rem]:hidden"
        />
        <Trail
          viewBox="0 0 120 120"
          paths={["M20 20 60 60l40-40m-40 40v40"]}
          className="hidden text-(--accent-1) @[24rem]:block"
        />
        {integrations.map(([name, icon, tone, placement]) => (
          <div
            key={name}
            className={`${card} ${lift} ${placement} relative flex min-w-0 items-center justify-center gap-1.5 px-2 py-1.5`}
          >
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full ${tones[tone]}`}
            >
              <Glyph name={icon} />
            </span>
            <div className="flex min-w-0 flex-col items-start">
              <span className={`font-semibold ${body}`}>{name}</span>
              <span
                className={`rounded-full bg-surface text-ink-muted ${label}`}
              >
                Demo
              </span>
            </div>
          </div>
        ))}
      </div>
    </Graphic>
  );
}
