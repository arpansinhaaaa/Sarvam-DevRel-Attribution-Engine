import Link from "next/link";
import type { ReactNode } from "react";
import CopyButton from "@/components/copy-button";
import {
  Alert,
  Badge,
  Icon,
  SectionCard,
  StatCard,
  buttonPrimary,
  buttonSecondary,
  buttonText,
  type BadgeState,
} from "@/components/ui";
import type { ProductEventCounts } from "@/db/services/telemetry";

export type IntegrationEventExample = {
  eventName: string;
  when: string;
  payload: string;
};

export type IntegrationSetupGuideProps = {
  endpoint: string;
  integrationId: string;
  integrationName: string;
  provider: string;
  status: string;
  eventCount: number;
  hasTestEvent: boolean;
  hasRealEvent: boolean;
  canManage: boolean;
  productEvents: ProductEventCounts;
  examplePayload: string;
  exampleCurl: string;
  sdkSnippet: string;
  pythonSnippet?: string;
  eventExamples: IntegrationEventExample[];
  authType?: "signature" | "bearer";
  showSdk?: boolean;
  customConnector?: boolean;
};

const TROUBLESHOOTING = [
  {
    problem: "Signature mismatch",
    fix: "Check that you sign `${timestamp}.${rawBody}` with the exact secret and send x-devrel-signature: sha256=<hex>.",
  },
  {
    problem: "Stale timestamp",
    fix: "The timestamp must be within 300 seconds in the past and 60 seconds in the future.",
  },
  {
    problem: "Duplicate event id",
    fix: "Reuse the same event_id on retries. Duplicate ids are ignored and never counted twice.",
  },
  {
    problem: "Wrong role",
    fix: "Only organisation owners and admins can test, rotate or revoke an integration.",
  },
  {
    problem: "Revoked or rotated secret",
    fix: "If you rotated or revoked the secret, update your backend with the new secret or create a new integration.",
  },
  {
    problem: "Events not showing",
    fix: "Check that the event name is in the allowed list and that the integration is active.",
  },
] as const;

function ChecklistItem({
  title,
  description,
  state,
  label,
  action,
}: {
  title: string;
  description: string;
  state: BadgeState;
  label: string;
  action?: ReactNode;
}) {
  return (
    <li className="flex min-w-0 flex-col rounded-panel border border-border bg-surface p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        <Badge state={state}>{label}</Badge>
      </div>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
        {description}
      </p>
      {action ? <div className="mt-3">{action}</div> : null}
    </li>
  );
}

export function IntegrationSetupGuide({
  endpoint,
  integrationId,
  integrationName,
  provider,
  status,
  eventCount,
  hasTestEvent,
  hasRealEvent,
  canManage,
  productEvents,
  examplePayload,
  exampleCurl,
  sdkSnippet,
  pythonSnippet,
  eventExamples,
  authType = "signature",
  showSdk = true,
  customConnector = false,
}: IntegrationSetupGuideProps) {
  return (
    <div className="space-y-6">
      <SectionCard
        title="Setup checklist"
        description={`Follow these four steps to connect ${integrationName} (${provider.replaceAll("_", " ")}). ${eventCount} event${eventCount === 1 ? "" : "s"} received so far.`}
      >
        {status !== "active" ? (
          <div className="mb-4">
            <Alert tone="warning">
              This integration is {status}. Create a new integration to resume
              receiving events.
            </Alert>
          </div>
        ) : null}
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <ChecklistItem
            title="Create the integration"
            description="The integration exists and has its own endpoint and secret."
            state="success"
            label="Done"
          />
          <ChecklistItem
            title="Copy the endpoint and save the secret"
            description="Save the secret in your backend secret manager. It is shown once at creation or rotation."
            state="warning"
            label="Do this"
            action={
              <a href="#step-1" className={buttonText}>
                Go to step 1 <Icon name="arrow" size={16} />
              </a>
            }
          />
          <ChecklistItem
            title="Send a test event"
            description="A test event checks the endpoint and signature. It is marked as a test and is not counted as a real activation."
            state={hasTestEvent ? "success" : "warning"}
            label={hasTestEvent ? "Done" : "Next step"}
            action={
              hasTestEvent ? undefined : canManage ? (
                <a href="#test-integration" className={buttonText}>
                  Send test event <Icon name="arrow" size={16} />
                </a>
              ) : (
                <span className="text-xs text-ink-muted">
                  Ask an owner or admin to send a test event.
                </span>
              )
            }
          />
          <ChecklistItem
            title="Send your first real event"
            description="Send api_key_created, first_api_call_succeeded or api_call_succeeded from your backend."
            state={hasRealEvent ? "success" : "neutral"}
            label={hasRealEvent ? "Done" : "Waiting"}
            action={
              hasRealEvent ? undefined : (
                <a href="#step-2" className={buttonText}>
                  Go to step 2 <Icon name="arrow" size={16} />
                </a>
              )
            }
          />
        </ol>
      </SectionCard>

      <div id="step-1" className="scroll-mt-24">
        <SectionCard
          title={
            customConnector
              ? "Step 1: Copy the endpoint and save the secret or token"
              : "Step 1: Copy the endpoint and save the secret"
          }
          description={
            authType === "bearer"
              ? "Send events to this URL from your backend. Send Authorization: Bearer <token> with every request."
              : "Send events to this URL from your backend. Sign every request with HMAC-SHA256 over `${timestamp}.${rawBody}` using the integration secret."
          }
        >
          <div className="flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded-control border border-border bg-page px-3 py-2 text-xs text-ink">
              {endpoint}
            </code>
            <CopyButton value={endpoint} label="Copy endpoint" />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink-muted">
              Integration ID
            </span>
            <code className="break-all rounded bg-page px-2 py-1 text-xs text-ink">
              {integrationId}
            </code>
            <CopyButton value={integrationId} label="Copy integration ID" />
          </div>
          <div className="mt-4 space-y-3">
            <Alert tone="warning">
              The secret is shown once at creation or rotation. Save it in your
              backend secret manager. If you lost it, rotate the secret below.
            </Alert>
            <Alert tone="info">
              Only send the event metadata required for analytics. Never send
              API keys, prompts, raw request bodies or source code. Allowed
              metadata keys are allow-listed server-side.
            </Alert>
          </div>
        </SectionCard>
      </div>

      <div id="step-2" className="scroll-mt-24">
        <SectionCard
          title="Step 2: Send events from your backend"
          description="Pick the way that fits your backend. You can use the test button, a signed cURL request or the TypeScript SDK."
        >
          <div className="grid gap-3 lg:grid-cols-2">
            <article className="flex min-w-0 flex-col rounded-panel border border-border bg-surface p-4 shadow-card">
              <div className="flex items-center gap-2">
                <Icon name="bolt" size={18} />
                <h3 className="text-sm font-semibold text-ink">
                  Send a test event
                </h3>
              </div>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-muted">
                Use the test button to check the endpoint and signature. A test
                event is marked as a test and is not counted as a real
                activation.
              </p>
              <div className="mt-4">
                {canManage ? (
                  <a href="#test-integration" className={buttonPrimary}>
                    Send test event <Icon name="arrow" size={16} />
                  </a>
                ) : (
                  <p className="text-sm text-ink-muted">
                    Ask an owner or admin to send a test event.
                  </p>
                )}
              </div>
            </article>

            <article className="flex min-w-0 flex-col rounded-panel border border-border bg-surface p-4 shadow-card">
              <div className="flex items-center gap-2">
                <Icon name="link" size={18} />
                <h3 className="text-sm font-semibold text-ink">
                  {authType === "bearer" ? "Bearer cURL" : "Signed cURL"}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {authType === "bearer" ? (
                  "Replace CONNECTOR_TOKEN with the bearer token you saved."
                ) : (
                  <>
                    Replace INTEGRATION_SECRET with the secret you saved. The
                    signature is HMAC-SHA256 over{" "}
                    <code className="rounded bg-page px-1 py-0.5 text-xs">
                      {"${timestamp}.${rawBody}"}
                    </code>
                    .
                  </>
                )}
              </p>
              <pre className="mt-3 flex-1 overflow-x-auto rounded-control bg-ink p-3 text-xs text-surface">
                {exampleCurl}
              </pre>
              <div className="mt-3">
                <CopyButton value={exampleCurl} label="Copy cURL" />
              </div>
            </article>

            {showSdk ? (
              <article className="flex min-w-0 flex-col rounded-panel border border-border bg-surface p-4 shadow-card">
                <div className="flex items-center gap-2">
                  <Icon name="integrations" size={18} />
                  <h3 className="text-sm font-semibold text-ink">
                    TypeScript SDK
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Use @devrel-attribution/sdk on your server. It signs every
                  request, retries transient failures and keeps the same event
                  id.
                </p>
                <pre className="mt-3 flex-1 overflow-x-auto rounded-control bg-ink p-3 text-xs text-surface">
                  {sdkSnippet}
                </pre>
                <div className="mt-3">
                  <CopyButton value={sdkSnippet} label="Copy SDK code" />
                </div>
              </article>
            ) : null}

            {showSdk && pythonSnippet ? (
              <article className="flex min-w-0 flex-col rounded-panel border border-border bg-surface p-4 shadow-card">
                <div className="flex items-center gap-2">
                  <Icon name="integrations" size={18} />
                  <h3 className="text-sm font-semibold text-ink">
                    Python SDK
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  Use the devrel-attribution package on your server. It uses
                  only the standard library and signs, retries and deduplicates
                  every event.
                </p>
                <pre className="mt-3 flex-1 overflow-x-auto rounded-control bg-ink p-3 text-xs text-surface">
                  {pythonSnippet}
                </pre>
                <div className="mt-3">
                  <CopyButton value={pythonSnippet} label="Copy Python code" />
                </div>
              </article>
            ) : null}

            <article className="flex min-w-0 flex-col rounded-panel border border-border bg-surface p-4 shadow-card">
              <div className="flex items-center gap-2">
                <Icon name="file" size={18} />
                <h3 className="text-sm font-semibold text-ink">
                  Example payload
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Send one event, or an object with an events array of up to 100
                events.
              </p>
              <pre className="mt-3 flex-1 overflow-x-auto rounded-control bg-ink p-3 text-xs text-surface">
                {examplePayload}
              </pre>
              <div className="mt-3">
                <CopyButton value={examplePayload} label="Copy payload" />
              </div>
            </article>
          </div>
        </SectionCard>
      </div>

      <div id="step-3" className="scroll-mt-24">
        <SectionCard
          title="Step 3: Send these events"
          description={
            customConnector
              ? "Send the external event names you mapped in the custom connector configuration. The table shows the BuildTrail event each mapping produces."
              : "Use the exact event names. Unknown names are rejected. Copy an example payload and replace the ids and timestamp."
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Events to send</caption>
              <thead>
                <tr className="border-y border-line bg-page text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">Event</th>
                  <th scope="col" className="px-4 py-3 font-medium">When to send</th>
                  <th scope="col" className="px-4 py-3 font-medium">Example</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {eventExamples.map((example) => (
                  <tr key={example.eventName} className="hover:bg-page">
                    <td className="px-4 py-3 align-top">
                      <code className="rounded bg-page px-1.5 py-0.5 text-xs font-semibold text-ink">
                        {example.eventName}
                      </code>
                    </td>
                    <td className="px-4 py-3 align-top text-ink-muted">
                      {example.when}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <CopyButton
                        value={example.payload}
                        label="Copy example"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4">
            <Alert tone="info">
              API keys created counts api_key_created. API calls succeeded
              counts first_api_call_succeeded and api_call_succeeded. API calls
              failed counts api_call_failed.
            </Alert>
          </div>
        </SectionCard>
      </div>

      <div id="step-4" className="scroll-mt-24">
        <SectionCard
          title="Step 4: See the numbers"
          description="These cards appear on Overview and Analytics. They are organisation totals across all integrations and respect the date range and campaign filter."
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard
              label="API keys created"
              value={productEvents.connected ? productEvents.apiKeysCreated : null}
              hint={
                productEvents.connected
                  ? "Verified integration events only"
                  : "Send api_key_created to see this number"
              }
            />
            <StatCard
              label="API calls succeeded"
              value={
                productEvents.connected ? productEvents.apiCallsSucceeded : null
              }
              hint={
                productEvents.connected
                  ? "First and later successful calls"
                  : "Send first_api_call_succeeded or api_call_succeeded"
              }
            />
            <StatCard
              label="API calls failed"
              value={productEvents.connected ? productEvents.apiCallsFailed : null}
              hint={
                productEvents.connected
                  ? "Verified integration events only"
                  : "Send api_call_failed to see this number"
              }
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/app" className={buttonSecondary}>
              Open Overview
            </Link>
            <Link href="/app/analytics" className={buttonSecondary}>
              Open Analytics
            </Link>
            <Link href="/app/journeys" className={buttonSecondary}>
              Open developer journeys
            </Link>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        title="Troubleshooting"
        description="Common problems and how to fix them."
      >
        <dl className="grid gap-3 md:grid-cols-2">
          {TROUBLESHOOTING.map((item) => (
            <div
              key={item.problem}
              className="rounded-panel border border-border bg-surface p-4 shadow-card"
            >
              <dt className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Icon name="warning" size={16} tone="amber" />
                {item.problem}
              </dt>
              <dd className="mt-2 text-sm leading-relaxed text-ink-muted">
                {item.fix}
              </dd>
            </div>
          ))}
        </dl>
      </SectionCard>
    </div>
  );
}
