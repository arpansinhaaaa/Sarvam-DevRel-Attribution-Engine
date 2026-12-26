import ChatAgent from "@/components/chat-agent";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

const SUGGESTED_PROMPTS = [
  "What does this product do?",
  "Which Sarvam products are used here?",
  "How do I import a CSV of event attendance?",
  "Summarise the organisation snapshot.",
];

export default async function AssistantPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Assistant" />;
  }

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="DevRel Assistant"
        description={`${membership.organisationName} · A ChatGPT-style assistant for the product. Upload CSV, images, PDFs or Google Forms links, talk by voice, and get answers in your language.`}
      />

      <SectionCard
        title="Chat"
        description="Answers use the organisation snapshot and any attachment you add. Images and PDFs go through Document AI (Sarvam Vision). Voice uses Saaras and Bulbul. Translation uses Mayura and Sarvam Translate."
      >
        <ChatAgent
          organisationId={membership.organisationId}
          suggestedPrompts={SUGGESTED_PROMPTS}
        />
      </SectionCard>

      <SectionCard
        title="How the assistant stays honest"
        description="The same rules apply to every AI feature in this workspace."
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
          <li>
            Only aggregate counts are sent to the model. Raw names, emails and
            secrets are never sent.
          </li>
          <li>
            Attachments are read from the file you upload. The assistant never
            invents numbers.
          </li>
          <li>
            When Sarvam is not configured or a model call fails, the reply is
            labelled as a deterministic fallback.
          </li>
          <li>
            Every reply shows the model, whether Document AI was used, and
            whether it was translated.
          </li>
        </ul>
      </SectionCard>
    </div>
  );
}
