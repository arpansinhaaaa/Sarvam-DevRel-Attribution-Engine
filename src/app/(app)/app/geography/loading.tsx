import { PageSkeleton } from "@/components/loading-skeletons";

export default function GeographyLoading() {
  return (
    <PageSkeleton
      label="Loading geography"
      cards={0}
      table
      sections={2}
    />
  );
}
