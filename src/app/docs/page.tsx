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
  title: "Developer Activity API and SDK Documentation",
  description:
    "Quick start for the BuildTrail canonical event API, signed webhooks, cURL and the TypeScript and Python SDKs.",
  path: "/docs",
});

const eventNames = [
  "developer_account_created",
  "api_key_created",
  "first_api_call_succeeded",
  "api_call_succeeded",
  "api_call_failed",
  "repeated_api_usage",
  "developer_onboarding_started",
  "developer_onboarding_completed",
  "project_created",
  "github_repository_linked",
  "github_commit_observed",
  "github_pull_request_observed",
  "github_release_observed",
  "project_submitted",
  "project_verified",
  "contribution_made",
  "developer_returned",
  "landing_page_visit",
  "registration_completed",
] as const;

const faq = [
  [
    "What is a canonical event?",
    "A canonical event is one normalised record in the single event pipeline. It carries an event name, a source type, a verification status, an occurrence time and allow-listed metadata.",
  ],
  [
    "How is a webhook request signed?",
    "Send x-devrel-timestamp and x-devrel-signature headers. The signature is sha256= followed by the HMAC-SHA256 of the timestamp, a dot and the raw request body, using the integration secret.",
  ],
  [
    "Is the SDK required?",
    "No. The SDK wraps the same signed webhook contract with retries, timeouts and idempotency. You can send signed requests from any language.",
  ],
  [
    "What metadata is accepted?",
    "Metadata is an allow-listed object of strings, numbers, booleans or null. API keys, tokens, prompts and raw request bodies are never accepted.",
  ],
] as const;

export default function DocsPage() {
  return (
    <MarketingShell>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Docs", path: "/docs" },
        ])}
      />
      <JsonLd data={faqJsonLd(faq)} />

      <section className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold tracking-wider text-ink-muted uppercase">
          Documentation
        </p>
        <h1 className="mt-2 max-w-3xl [font-family:var(--ds-font-heading)] text-[36px] leading-[1.1] font-semibold tracking-tight text-ink sm:text-[44px]">
          Developer activity API and SDK documentation
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
          Send canonical developer events from your product with a signed
          webhook or the TypeScript SDK. Every event keeps its source and
          verification status.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/integrations" className={buttonPrimary}>
            Integration methods
          </Link>
          <Link href="/support" className={buttonSecondary}>
            Get support
          </Link>
        </div>
      </section>

      <MarketingSection eyebrow="Quick start" title="Send your first event">
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
          <li>Create an integration in your workspace and copy its ID and secret.</li>
          <li>
            Send events to{" "}
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">
              POST /api/integrations/&#123;integrationId&#125;/events
            </code>
            .
          </li>
          <li>
            Sign the request with the integration secret and a unix timestamp.
          </li>
          <li>
            Check the response: <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">202</code>{" "}
            with <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">accepted</code>,{" "}
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">duplicates</code> and{" "}
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">rejected</code>.
          </li>
        </ol>
      </MarketingSection>

      <MarketingSection eyebrow="SDK" title="TypeScript SDK">
        <p className="text-sm leading-relaxed text-ink-muted">
          Install <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">@devrel-attribution/sdk</code>{" "}
          and send typed events with signing, timeout, retry and idempotency.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-ink p-4 text-xs text-surface">
{`import { DevRelClient } from "@devrel-attribution/sdk";

const client = new DevRelClient({
  endpoint: "https://your-app.vercel.app",
  integrationId: process.env.DEVREL_INTEGRATION_ID!,
  secret: process.env.DEVREL_SECRET!,
  timeoutMs: 5000,
  maxRetries: 2,
  environment: "production",
});

const result = await client.sendEvent({
  eventName: "first_api_call_succeeded",
  developerId: "00000000-0000-0000-0000-000000000010",
  metadata: { product: "sarvam-105b" },
});`}
        </pre>
      </MarketingSection>

      <MarketingSection eyebrow="Python SDK" title="Python SDK">
        <p className="text-sm leading-relaxed text-ink-muted">
          Install the standard-library-only <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">devrel-attribution</code>{" "}
          package from <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">packages/sdk-python</code>{" "}
          and send events with signing, timeout, retry and idempotency.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-ink p-4 text-xs text-surface">
{`from devrel_attribution import DevRelClient, DevRelEvent

client = DevRelClient(
    endpoint="https://your-app.vercel.app",
    integration_id=os.environ["DEVREL_INTEGRATION_ID"],
    secret=os.environ["DEVREL_SECRET"],
    timeout_ms=5000,
    max_retries=2,
    environment="production",
)

result = client.send_event(
    DevRelEvent(
        event_name="first_api_call_succeeded",
        developer_id="00000000-0000-0000-0000-000000000010",
        metadata={"product": "sarvam-105b"},
    )
)`}
        </pre>
      </MarketingSection>

      <MarketingSection eyebrow="cURL" title="Signed cURL">
        <p className="text-sm leading-relaxed text-ink-muted">
          Sign <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">timestamp.rawBody</code>{" "}
          with HMAC-SHA256 and send the timestamp and signature headers.
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl bg-ink p-4 text-xs text-surface">
{`TS=$(date +%s)
BODY='{"events":[{"event_id":"evt_example_001","event_name":"first_api_call_succeeded","occurred_at":"2026-12-27T10:00:00Z","environment":"production","metadata":{"product":"speech"}}]}'
SIG=$(printf '%s' "$TS.$BODY" | openssl dgst -sha256 -hmac "$INTEGRATION_SECRET" | awk '{print $2}')
curl -X POST "https://your-app.vercel.app/api/integrations/$INTEGRATION_ID/events" \\
  -H "Content-Type: application/json" \\
  -H "x-devrel-timestamp: $TS" \\
  -H "x-devrel-signature: sha256=$SIG" \\
  -d "$BODY"`}
        </pre>
      </MarketingSection>

      <MarketingSection eyebrow="Webhook" title="Signing contract">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink-muted">
          <li>
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">x-devrel-timestamp</code>:
            unix seconds.
          </li>
          <li>
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">x-devrel-signature</code>:
            <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">sha256=&lt;HMAC-SHA256(secret, &quot;timestamp.rawBody&quot;)&gt;</code>.
          </li>
          <li>
            Body: <code className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs text-ink">&#123; &quot;events&quot;: [ ... ] &#125;</code>{" "}
            in snake_case.
          </li>
          <li>Requests outside the replay window are rejected.</li>
        </ul>
      </MarketingSection>

      <MarketingSection eyebrow="Event model" title="Canonical event names">
        <ul className="flex flex-wrap gap-2">
          {eventNames.map((name) => (
            <li
              key={name}
              className="rounded-full border border-border bg-surface px-3 py-1 font-mono text-xs text-ink"
            >
              {name}
            </li>
          ))}
        </ul>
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
