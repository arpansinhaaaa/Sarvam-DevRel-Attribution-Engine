import Link from "next/link";
import { PageHeader, SectionCard } from "@/components/ui";
import {
  COWORK_DASHBOARD_URL,
  MANAGED_AGENTS_BASE_URL,
  MANAGED_AGENTS_ORIGIN_HEADER,
  MANAGED_AGENTS_ORIGIN_VALUE,
} from "@/lib/cowork";
import { getServerEnv } from "@/lib/env";
import { getActiveMembership, getWorkspaceContextCached } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function CoWorkIntegrationPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <div className="max-w-xl rounded-lg border border-neutral-200 p-6">
        <h1 className="text-lg font-semibold text-neutral-900">CoWork</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Create your organisation on the overview page first.
        </p>
      </div>
    );
  }

  const appUrl = getServerEnv().APP_URL.replace(/\/$/, "");
  const webhookUrl = `${appUrl}/api/integrations/{integrationId}/events`;

  return (
    <div className="max-w-4xl space-y-8">
      <PageHeader
        title="Sarvam CoWork"
        description="Use CoWork for the weekly report agent and connect it to this workspace in three ways, from no-code to a signed webhook."
        actions={
          <>
            <a
              href={COWORK_DASHBOARD_URL}
              target="_blank"
              rel="noreferrer"
              className="rounded-md bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white"
            >
              Open CoWork
            </a>
            <Link
              href="/app/integrations"
              className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
            >
              Back to integrations
            </Link>
          </>
        }
      />

      <SectionCard
        title="What CoWork is"
        description="CoWork is Sarvam's agent workspace at indus.sarvam.ai/indus. You can chat with it, build agents in plain English, add Connectors (Gmail, Slack, GitHub, Google Drive and more), and run agents on a schedule."
      >
        <p className="text-sm text-neutral-700">
          CoWork is a workspace you use in the browser. The code-facing sibling
          is the Sarvam Managed Agents REST API, which lets this app create,
          deploy and talk to an agent from code. Both can send results back to
          this app through the signed webhook below.
        </p>
      </SectionCard>

      <SectionCard
        title="Option 1: Weekly report agent (no code)"
        description="Fastest path. Use the report page to copy a grounded prompt and JSON payload, then paste it into your CoWork weekly report agent."
      >
        <ol className="list-decimal space-y-1 pl-5 text-sm text-neutral-700">
          <li>
            Open the{" "}
            <Link
              href="/app/reports"
              className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
            >
              Weekly report
            </Link>{" "}
            page and copy the CoWork prompt.
          </li>
          <li>Open CoWork and paste the prompt into your weekly report agent.</li>
          <li>Review the draft. The agent only drafts; a person decides what to publish.</li>
          <li>
            Add a Scheduled Task in CoWork so the agent runs every week.
          </li>
        </ol>
      </SectionCard>

      <SectionCard
        title="Option 2: Signed webhook (code)"
        description="Let a CoWork or Managed Agent send structured results back into the canonical event pipeline."
      >
        <ol className="list-decimal space-y-2 pl-5 text-sm text-neutral-700">
          <li>
            On the{" "}
            <Link
              href="/app/integrations"
              className="font-medium text-neutral-900 underline decoration-neutral-300 underline-offset-2 hover:decoration-neutral-900"
            >
              Integrations
            </Link>{" "}
            page, create an integration with type{" "}
            <span className="font-medium text-neutral-900">
              Sarvam CoWork agent
            </span>
            . Copy the integration ID and secret.
          </li>
          <li>
            Point the agent at{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
              {webhookUrl}
            </code>
            .
          </li>
          <li>
            Sign every request with the integration secret. Send the headers{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
              x-devrel-timestamp
            </code>{" "}
            (unix seconds) and{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
              x-devrel-signature
            </code>{" "}
            (HMAC-SHA256 over{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
              {"${timestamp}.${rawBody}"}
            </code>
            , prefixed with{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
              sha256=
            </code>
            ).
          </li>
          <li>
            Send canonical events such as{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
              contribution_made
            </code>{" "}
            or{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
              project_submitted
            </code>
            . Duplicate event IDs are idempotent.
          </li>
        </ol>
        <pre className="mt-4 overflow-auto rounded-md bg-neutral-950 p-4 text-xs text-neutral-100">
{`curl -X POST "${webhookUrl}" \\
  -H "Content-Type: application/json" \\
  -H "x-devrel-timestamp: $(date +%s)" \\
  -H "x-devrel-signature: sha256=<hmac>" \\
  -d '{
    "event_id": "cowork_weekly_2026_12_25",
    "event_name": "contribution_made",
    "occurred_at": "2026-12-25T10:00:00.000Z",
    "environment": "production",
    "metadata": { "provider": "cowork", "source": "weekly_report_agent" }
  }'`}
        </pre>
      </SectionCard>

      <SectionCard
        title="Option 3: Managed Agents REST API (code)"
        description="Create and deploy an agent from code, then send it the weekly report data. Use the same SARVAM_API_KEY as the other Sarvam products."
      >
        <p className="text-sm text-neutral-700">
          Base URL:{" "}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
            {MANAGED_AGENTS_BASE_URL}
          </code>
          . Send{" "}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
            Authorization: Bearer $SARVAM_API_KEY
          </code>{" "}
          and{" "}
          <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
            {MANAGED_AGENTS_ORIGIN_HEADER}: {MANAGED_AGENTS_ORIGIN_VALUE}
          </code>
          .
        </p>
        <pre className="mt-4 overflow-auto rounded-md bg-neutral-950 p-4 text-xs text-neutral-100">
{`BASE=${MANAGED_AGENTS_BASE_URL}
H=(-H "Authorization: Bearer $SARVAM_API_KEY" \\
   -H "${MANAGED_AGENTS_ORIGIN_HEADER}: ${MANAGED_AGENTS_ORIGIN_VALUE}" \\
   -H "Content-Type: application/json")

# 1. Create an agent
AGENT_ID=$(curl -s -X POST "$BASE/v2/agents" "\${H[@]}" \\
  -d '{"name":"weekly-devrel-report","instructions":"Draft a weekly DevRel report from the JSON data. Never invent numbers."}' \\
  | jq -r .id)

# 2. Save a version and deploy it
curl -s -X POST "$BASE/v2/agents/$AGENT_ID/versions" "\${H[@]}" -d '{"note":"First version"}'
curl -s -X POST "$BASE/v2/agents/$AGENT_ID/deploy" "\${H[@]}" -d '{"version":1}'

# 3. Start a session and send the report data
SESSION_ID=$(curl -s -X POST "$BASE/v1/conversations" "\${H[@]}" \\
  -d '{"agentId":"'$AGENT_ID'"}' | jq -r .id)
curl -N -X POST "$BASE/v1/responses" "\${H[@]}" -d '{
  "id":"'$SESSION_ID'",
  "agentId":"'$AGENT_ID'",
  "message":{"id":"'$(uuidgen)'","role":"user","parts":[{"type":"text","text":"<paste CoWork prompt here>"}]}
}'`}
        </pre>
        <p className="mt-3 text-xs text-neutral-500">
          A new agent is a draft. Save a version and deploy it before sending a
          message. If you created the agent in the CoWork dashboard, copy its
          agent ID and use that instead of creating a new one.
        </p>
      </SectionCard>

      <SectionCard
        title="What we need from you to finish the live connection"
        description="The app already has the signed webhook and the weekly report export. To wire your existing CoWork agent end to end, share:"
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
          <li>The CoWork agent ID (from the agent in your dashboard).</li>
          <li>
            A Sarvam API key with access to Managed Agents, stored as{" "}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">
              SARVAM_API_KEY
            </code>{" "}
            in <code className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs">.env.local</code>.
          </li>
          <li>
            Whether the agent should post results back to the signed webhook,
            and which canonical event name it should use.
          </li>
        </ul>
      </SectionCard>
    </div>
  );
}
