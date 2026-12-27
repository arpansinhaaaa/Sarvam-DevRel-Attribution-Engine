import { PageSkeleton } from "@/components/loading-skeletons";

export default function ReportsLoading() {
  return (
    <PageSkeleton
      label="Loading reports"
      cards={5}
      table
      sections={2}
    />
  );
}
