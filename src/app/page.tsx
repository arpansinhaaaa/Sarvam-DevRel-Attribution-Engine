import Link from "next/link";
import { buttonPrimary, buttonSecondary } from "@/components/ui";

const FEATURES = [
  {
    title: "Canonical event pipeline",
    description:
      "Every webhook, SDK, GitHub and simulated event enters one pipeline with provenance, validation and idempotency.",
    icon: (
      <>
        <path d="M4 6h12M4 12h12M4 18h12" />
        <circle cx="8" cy="6" r="1.5" />
        <circle cx="14" cy="12" r="1.5" />
        <circle cx="10" cy="18" r="1.5" />
      </>
    ),
  },
  {
    title: "Ambassador intelligence",
    description:
      "Invite ambassadors, keep a manual status history and see a transparent potential score with evidence coverage.",
    icon: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 19a6 6 0 0 1 12 0" />
        <path d="M16 6h4M18 4v4" />
      </>
    ),
  },
  {
    title: "Attribution evidence graph",
    description:
      "Click any connection to see the stored record that proves it. Unsupported relationships are never invented.",
    icon: (
      <>
        <circle cx="5" cy="6" r="2" />
        <circle cx="19" cy="6" r="2" />
        <circle cx="12" cy="18" r="2" />
        <path d="M7 6h10M6.5 7.5 11 16M17.5 7.5 13 16" />
      </>
    ),
  },
  {
    title: "India geography",
    description:
      "A state and UT tile map with cities and colleges. Location comes from profiles and event records, never IP addresses.",
    icon: (
      <>
        <path d="M12 21s6-5.5 6-11a6 6 0 0 0-12 0c0 5.5 6 11 6 11z" />
        <circle cx="12" cy="10" r="2" />
      </>
    ),
  },
  {
    title: "Sarvam AI copilot",
    description:
      "Ask plain-language questions about ambassadors, sources, campaigns and retention. Every answer shows its evidence and caveats.",
    icon: (
      <>
        <path d="M12 3l2.2 5.3L20 10l-5.8 1.7L12 17l-2.2-5.3L4 10l5.8-1.7z" />
        <path d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
      </>
    ),
  },
  {
    title: "CoWork weekly reports",
    description:
      "Export grounded JSON, let your CoWork agent draft the weekly report, and keep a person in the loop before publishing.",
    icon: (
      <>
        <path d="M7 3h7l4 4v14H7z" />
        <path d="M10 12h6M10 16h6M10 8h3" />
      </>
    ),
  },
];

const STEPS = [
  {
    number: "01",
    title: "Connect your sources",
    description:
      "Create a signed webhook, API usage connector, GitHub link or run the simulator to see the pipeline end to end.",
  },
  {
    number: "02",
    title: "Track developer outcomes",
    description:
      "Registrations, attendance, verified API activations, projects and retention are tracked separately and never conflated.",
  },
  {
    number: "03",
    title: "Ask and act",
    description:
      "Use the Copilot, leaderboards, geography explorer and weekly reports to decide where to invest next.",
  },
];

const SARVAM_PRODUCTS = [
  {
    name: "Sarvam 105B",
    role: "Primary chat model for the DevRel Copilot and event report review.",
  },
  {
    name: "Sarvam Prism",
    role: "Decision model that flags inconsistencies in event reports.",
  },
  {
    name: "Sarvam Dictate",
    role: "Voice notes for campaign and event descriptions.",
  },
  {
    name: "Saaras",
    role: "Speech-to-text for Copilot voice questions.",
  },
  {
    name: "Bulbul",
    role: "Text-to-speech audio summaries of Copilot answers.",
  },
  {
    name: "Sarvam CoWork",
    role: "Agent workspace for drafting the weekly report.",
  },
  {
    name: "Managed Agents",
    role: "REST API for creating and running agents from code.",
  },
];

const PRINCIPLES = [
  "Missing telemetry is shown as not connected, never as zero.",
  "Simulated demo data is labelled everywhere and excluded from production reports.",
  "Verified API activations come only from verified integrations or admin-verified events.",
  "AI explains the numbers; SQL and the app compute them.",
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-900 text-sm font-semibold text-white">
              D
            </span>
            <span className="text-sm font-semibold tracking-tight">
              DevRel Attribution Engine
            </span>
          </Link>
          <nav
            className="hidden items-center gap-6 text-sm text-neutral-600 md:flex"
            aria-label="Primary"
          >
            <a href="#features" className="hover:text-neutral-900">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-neutral-900">
              How it works
            </a>
            <a href="#sarvam" className="hover:text-neutral-900">
              Sarvam AI
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
            >
              Sign in
            </Link>
            <Link href="/signup" className={buttonPrimary}>
              Create workspace
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(251,146,60,0.16),transparent_70%)]"
          />
          <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-2 lg:items-center lg:pt-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Built with Sarvam AI
              </span>
              <h1 className="mt-5 text-4xl font-semibold tracking-tight text-neutral-900 sm:text-5xl">
                Measure what your developer programmes actually produce.
              </h1>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-neutral-600">
                Connect campaigns, events and community ambassadors to real
                developer outcomes: account creation, API activation, projects
                and retention, with evidence behind every number.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/signup" className={buttonPrimary}>
                  Create your workspace
                </Link>
                <Link href="/login" className={buttonSecondary}>
                  Sign in
                </Link>
              </div>
              <p className="mt-4 text-xs text-neutral-500">
                India-first · Evidence-backed · Missing telemetry is shown as
                not connected, never zero.
              </p>
            </div>

            <div className="relative">
              <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-xl shadow-neutral-900/5">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                    Programme overview
                  </p>
                  <span className="rounded-full border border-green-200 bg-green-50 px-2 py-0.5 text-[11px] font-medium text-green-700">
                    Verified telemetry
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                      Developers
                    </p>
                    <p className="mt-1 text-xl font-semibold tabular-nums">
                      1,284
                    </p>
                  </div>
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                      Activations
                    </p>
                    <p className="mt-1 text-xl font-semibold tabular-nums">
                      412
                    </p>
                  </div>
                  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
                      Projects
                    </p>
                    <p className="mt-1 text-xl font-semibold tabular-nums">
                      96
                    </p>
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  {[
                    { label: "Registered", width: "100%" },
                    { label: "Attended", width: "72%" },
                    { label: "Verified API activation", width: "38%" },
                    { label: "Project submitted", width: "22%" },
                  ].map((stage) => (
                    <div key={stage.label}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-neutral-700">
                          {stage.label}
                        </span>
                        <span className="tabular-nums text-neutral-500">
                          {stage.width}
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full rounded bg-neutral-100">
                        <div
                          className="h-2 rounded bg-neutral-900"
                          style={{ width: stage.width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <p className="mt-4 text-[11px] text-neutral-500">
                  Illustrative preview. Every number in the app comes from
                  stored records.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="features"
          className="border-t border-neutral-200 bg-neutral-50 py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                What is inside
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                One evidence-backed workspace for your developer programme.
              </h2>
              <p className="mt-3 text-neutral-600">
                From the first campaign click to a verified API activation, the
                platform keeps provenance attached to every record.
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neutral-900 text-white">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {feature.icon}
                    </svg>
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-neutral-900">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                How it works
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                Three steps from scattered activity to clear outcomes.
              </h2>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {STEPS.map((step) => (
                <div
                  key={step.number}
                  className="rounded-xl border border-neutral-200 bg-white p-6 shadow-sm"
                >
                  <p className="text-xs font-semibold tracking-wider text-amber-600">
                    {step.number}
                  </p>
                  <h3 className="mt-2 text-base font-semibold text-neutral-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section
          id="sarvam"
          className="border-t border-neutral-200 bg-neutral-950 py-20 text-white"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Sarvam AI
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight">
                AI that explains the numbers, never invents them.
              </h2>
              <p className="mt-3 text-neutral-300">
                Sarvam models handle language, review and drafting. SQL and the
                application compute every metric, and every AI answer shows
                which model answered.
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {SARVAM_PRODUCTS.map((product) => (
                <div
                  key={product.name}
                  className="rounded-xl border border-white/10 bg-white/5 p-5"
                >
                  <h3 className="text-sm font-semibold text-white">
                    {product.name}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-300">
                    {product.role}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-8 sm:p-10">
              <h2 className="text-2xl font-semibold tracking-tight">
                Honest data by design.
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {PRINCIPLES.map((principle) => (
                  <div key={principle} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-white">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 20 20"
                        className="h-3 w-3"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M5 10.5 8.5 14 15 7" />
                      </svg>
                    </span>
                    <p className="text-sm leading-relaxed text-neutral-700">
                      {principle}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-neutral-200 bg-neutral-50 py-20">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h2 className="text-3xl font-semibold tracking-tight">
              Ready to see what your programme produces?
            </h2>
            <p className="mt-3 text-neutral-600">
              Create a workspace, invite ambassadors, connect a source and watch
              verified outcomes flow through one canonical pipeline.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/signup" className={buttonPrimary}>
                Create your workspace
              </Link>
              <Link href="/login" className={buttonSecondary}>
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-sm text-neutral-500 sm:flex-row sm:px-6">
          <p>DevRel Attribution Engine · Built for the Sarvam Hackathon</p>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-neutral-900">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-neutral-900">
              Create workspace
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
