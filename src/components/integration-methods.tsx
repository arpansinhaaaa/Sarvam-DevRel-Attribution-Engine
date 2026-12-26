import Link from "next/link";
import {
  Badge,
  SectionCard,
  buttonPrimary,
  buttonSecondary,
} from "@/components/ui";

const STEPS = [
  {
    number: "1",
    title: "Create an integration",
    description:
      "Choose a type, give it a name and copy the secret. The secret is shown once.",
  },
  {
    number: "2",
    title: "Send signed events",
    description:
      "Send events from your backend when a developer creates a key, makes a call or builds a project.",
  },
  {
    number: "3",
    title: "See verified numbers",
    description:
      "Open Overview, Analytics or a developer profile to see API keys created and API calls.",
  },
] as const;

type MethodStatus = "recommended" | "available" | "coming_soon";

type Method = {
  name: string;
  description: string;
  status: MethodStatus;
  actionLabel: string;
  href: string | null;
};

const METHODS: Method[] = [
  {
    name: "API usage connector",
    description:
      "Best for most companies. Send signed events for API keys, calls and projects.",
    status: "recommended",
    actionLabel: "Create integration",
    href: "#create-integration",
  },
  {
    name: "Universal webhook",
    description: "Send any canonical event from any backend.",
    status: "available",
    actionLabel: "Create integration",
    href: "#create-integration",
  },
  {
    name: "Developer activity SDK",
    description:
      "Use the TypeScript SDK on your server. It signs and retries for you.",
    status: "available",
    actionLabel: "Create integration",
    href: "#create-integration",
  },
  {
    name: "GitHub integration",
    description:
      "Link repositories to see commit, pull request and release evidence.",
    status: "available",
    actionLabel: "Set up GitHub",
    href: "/app/integrations/github",
  },
  {
    name: "Sarvam CoWork agent",
    description:
      "Let a CoWork agent draft weekly reports and post results back.",
    status: "available",
    actionLabel: "Set up CoWork",
    href: "/app/integrations/cowork",
  },
  {
    name: "Simulated developer platform",
    description:
      "Generate a demo journey. Simulated events are labelled and excluded from reports.",
    status: "available",
    actionLabel: "Open simulator",
    href: "/app/simulator",
  },
  {
    name: "Custom platform connector",
    description:
      "Bring your own adapter, authentication and event mapping for your platform.",
    status: "available",
    actionLabel: "Create integration",
    href: "#create-integration",
  },
  {
    name: "CSV import",
    description:
      "Upload a spreadsheet with column mapping, preview and validation.",
    status: "available",
    actionLabel: "Open CSV import",
    href: "/app/import",
  },
];

function MethodBadge({ status }: { status: MethodStatus }) {
  if (status === "recommended") {
    return <Badge state="success">Recommended</Badge>;
  }
  if (status === "coming_soon") {
    return <Badge state="neutral">Coming soon</Badge>;
  }
  return <Badge state="success">Available</Badge>;
}

export function IntegrationHowItWorks() {
  return (
    <SectionCard
      title="How it works"
      description="Connect your backend in three steps. Every event goes through the same canonical pipeline."
    >
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((step) => (
          <li key={step.number} className="flex gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft font-heading text-sm font-semibold text-indigo"
            >
              {step.number}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-ink">{step.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                {step.description}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </SectionCard>
  );
}

export function IntegrationMethods() {
  return (
    <SectionCard
      title="Which method should I use?"
      description="Start with the API usage connector. Use another method if it fits your setup better."
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {METHODS.map((method) => (
          <article
            key={method.name}
            className="flex min-w-0 flex-col rounded-panel border border-border bg-surface p-4 shadow-card"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">{method.name}</h3>
              <MethodBadge status={method.status} />
            </div>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
              {method.description}
            </p>
            <div className="mt-4">
              {method.href === null ? (
                <button type="button" disabled className={buttonSecondary}>
                  {method.actionLabel}
                </button>
              ) : method.href.startsWith("#") ? (
                <a href={method.href} className={buttonPrimary}>
                  {method.actionLabel}
                </a>
              ) : (
                <Link href={method.href} className={buttonPrimary}>
                  {method.actionLabel}
                </Link>
              )}
            </div>
          </article>
        ))}
      </div>
    </SectionCard>
  );
}
