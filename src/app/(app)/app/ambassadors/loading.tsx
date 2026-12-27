import { PageSkeleton } from "@/components/loading-skeletons";

export default function AmbassadorsLoading() {
  return (
    <PageSkeleton
      label="Loading ambassadors"
      maxWidth="5xl"
      cards={6}
      table
    />
  );
}
