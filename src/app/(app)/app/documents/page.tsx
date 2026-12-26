import DocumentImportPanel from "@/components/document-import-panel";
import { NoOrganisationState, PageHeader, SectionCard } from "@/components/ui";
import {
  getActiveMembership,
  getWorkspaceContextCached,
} from "@/lib/server/session";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const context = await getWorkspaceContextCached();
  if (!context) return null;
  const membership = await getActiveMembership(context);
  if (!membership) {
    return <NoOrganisationState title="Documents" />;
  }

  return (
    <div className="max-w-5xl space-y-8">
      <PageHeader
        title="Documents"
        description={`${membership.organisationName} · Read attendance sheets, event PDFs, images and CSV exports with Document AI (Sarvam Vision).`}
      />

      <SectionCard
        title="Read a document"
        description="Upload a CSV, image, PDF or text file. Images and PDFs go through Document AI (Sarvam Vision). CSV and text are read locally."
      >
        <DocumentImportPanel organisationId={membership.organisationId} />
      </SectionCard>

      <SectionCard
        title="What happens to the file"
        description="Files are processed for this request only."
      >
        <ul className="list-disc space-y-1 pl-5 text-sm text-neutral-700">
          <li>
            Images and PDFs are sent to Document AI (Sarvam Vision) and parsed
            into text.
          </li>
          <li>
            CSV and plain text are read in the app without sending the file to
            Sarvam.
          </li>
          <li>
            The extracted text is shown for review. Nothing is imported into the
            database from this page.
          </li>
          <li>Keep files under 20 MB.</li>
        </ul>
      </SectionCard>
    </div>
  );
}
