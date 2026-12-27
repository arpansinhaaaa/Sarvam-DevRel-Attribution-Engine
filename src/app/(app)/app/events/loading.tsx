import { PageSkeleton } from "@/components/loading-skeletons";

export default function EventsLoading() {
  return (
    <PageSkeleton
      label="Loading events"
      cards={7}
      table
    />
  );
}
