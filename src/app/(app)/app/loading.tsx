import { PageSkeleton } from "@/components/loading-skeletons";

export default function OverviewLoading() {
  return (
    <PageSkeleton
      label="Loading overview"
      cards={5}
      chart
      sections={2}
    />
  );
}
