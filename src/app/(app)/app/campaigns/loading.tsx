import { PageSkeleton } from "@/components/loading-skeletons";

export default function CampaignsLoading() {
  return (
    <PageSkeleton
      label="Loading campaigns"
      cards={5}
      table
    />
  );
}
