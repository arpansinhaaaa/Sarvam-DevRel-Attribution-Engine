import { PageSkeleton } from "@/components/loading-skeletons";

export default function InsightsLoading() {
  return (
    <PageSkeleton
      label="Loading insights"
      cards={0}
      sections={2}
    />
  );
}
