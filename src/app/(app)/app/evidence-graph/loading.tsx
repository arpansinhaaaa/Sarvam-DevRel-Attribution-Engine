import { PageSkeleton } from "@/components/loading-skeletons";

export default function EvidenceGraphLoading() {
  return (
    <PageSkeleton
      label="Loading evidence graph"
      cards={3}
      sections={2}
    />
  );
}
