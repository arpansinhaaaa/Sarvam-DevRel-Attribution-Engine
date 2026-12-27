import { PageSkeleton } from "@/components/loading-skeletons";

export default function IntegrationsLoading() {
  return (
    <PageSkeleton
      label="Loading integrations"
      cards={0}
      table
      sections={2}
    />
  );
}
