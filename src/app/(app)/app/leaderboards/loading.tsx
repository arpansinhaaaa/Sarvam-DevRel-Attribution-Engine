import { PageSkeleton } from "@/components/loading-skeletons";

export default function LeaderboardsLoading() {
  return (
    <PageSkeleton
      label="Loading leaderboards"
      cards={0}
      table
    />
  );
}
