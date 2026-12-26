"use client";

import dynamic from "next/dynamic";

/**
 * Recharts is the largest client dependency in the workspace. Loading the
 * chart through next/dynamic keeps it out of the initial bundle for pages
 * that do not render it and loads its chunk on demand.
 */
const MonthlyTrendChart = dynamic(() => import("./monthly-trend-chart"), {
  loading: () => (
    <div
      role="status"
      aria-label="Loading monthly trend chart"
      className="h-64 w-full animate-pulse rounded-xl bg-surface-subtle"
    />
  ),
});

export default MonthlyTrendChart;
