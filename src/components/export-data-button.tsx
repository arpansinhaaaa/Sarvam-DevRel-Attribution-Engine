import { buttonSecondary } from "@/components/ui";

export default function ExportDataButton({
  organisationId,
}: {
  organisationId: string;
}) {
  return (
    <a
      href={`/api/organisations/${organisationId}/export`}
      className={buttonSecondary}
    >
      Download all data (JSON)
    </a>
  );
}
