import { PageSkeleton } from "@/components/loading-skeletons";

export default function JourneysLoading() {
  return (
    <PageSkeleton
      label="Loading journeys"
      cards={6}
      table
    />
  );
}
