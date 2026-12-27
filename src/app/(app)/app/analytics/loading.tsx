import { PageSkeleton } from "@/components/loading-skeletons";

export default function AnalyticsLoading() {
  return (
    <PageSkeleton
      label="Loading analytics"
      cards={8}
      chart
      table
    />
  );
}
