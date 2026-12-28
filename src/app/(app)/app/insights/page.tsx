import Link from "next/link";
import CopilotChat from "@/components/copilot-chat";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import { getOrganisationAiSettings } from "@/db/services/ai-settings";
import { COPILOT_SUGGESTED_QUESTIONS } from "@/lib/sarvam/copilot";
import {
  DEFAULT_STT_MODEL_ID,
  DEFAULT_TTS_MODEL_ID,
} from "@/lib/sarvam/models";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function InsightsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return (
      <NoOrganisationState title="AI Insights" />
    );
  }

  const aiSettings = await getOrganisationAiSettings(
    membership.organisationId,
  );

  return (
    <div className="max-w-6xl space-y-8">
      <PageHeader
        title="AI Insights"
        description={`${membership.organisationName} · Ask the DevRel Copilot plain-language questions about ambassadors, sources, campaigns, retention and geography. Every answer shows its evidence and caveats.`}
        actions={
          <Link
            href="/app/settings"
            className="inline-flex min-h-11 items-center rounded-lg border border-border-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface-subtle"
          >
            AI model settings
          </Link>
        }
      />

      <SectionCard
        title="DevRel Copilot"
        description="Answers come from allow-listed, organisation-scoped aggregates. The model explains the numbers; SQL and the app compute them."
      >
        <CopilotChat
          organisationId={membership.organisationId}
          suggestedQuestions={COPILOT_SUGGESTED_QUESTIONS.map(
            (item) => item.question,
          )}
        />
      </SectionCard>

      <SectionCard
        title="How the Copilot stays honest"
        description="The same rules apply to every AI feature in this workspace."
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-ink">
          <li>
            Only allow-listed metric intents run: top ambassadors, sources,
            campaign funnels, retention, geography and the programme overview.
          </li>
          <li>
            The model receives compact aggregates only. Raw names, emails,
            secrets and participant timelines are never sent.
          </li>
          <li>
            Every number traces to stored records. Missing telemetry is shown
            as not connected, never as zero.
          </li>
          <li>
            Every question is audit-logged with the intent, model ID and
            whether a live model call happened.
          </li>
          <li>
            When Sarvam is not configured or a model call fails, the answer is
            clearly labelled as a deterministic fallback.
          </li>
        </ul>
        <p className="mt-3 text-xs text-muted">
          Primary chat model: {aiSettings.primaryChatModel} · fallback:{" "}
          {aiSettings.fallbackChatModel} · voice input: {DEFAULT_STT_MODEL_ID}{" "}
          · audio summary: {DEFAULT_TTS_MODEL_ID}
        </p>
      </SectionCard>
    </div>
  );
}
