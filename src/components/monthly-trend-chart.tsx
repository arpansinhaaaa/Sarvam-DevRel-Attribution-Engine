"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { usePrefersReducedMotion } from "./use-prefers-reduced-motion";

export default function MonthlyTrendChart({
  data,
}: {
  data: Array<{
    month: string;
    events: number;
    registrations: number;
    attendance: number;
    verifiedActivations: number;
  }>;
}) {
  const reducedMotion = usePrefersReducedMotion();

  if (data.length === 0) {
    return (
      <p className="text-sm text-muted">
        No dated activity in this range.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div
        role="img"
        aria-label="Monthly trend chart showing approved events, registrations and attendance by month. The data table below lists the exact values."
        className="h-64 w-full"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--ds-border)"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={{ stroke: "var(--ds-border)" }}
              tick={{ fontSize: 11, fill: "var(--ds-muted)" }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "var(--ds-muted)" }}
              width={32}
            />
            <Tooltip
              cursor={{ fill: "var(--ds-page)" }}
              contentStyle={{
                borderRadius: 12,
                border: "1px solid var(--ds-border)",
                background: "var(--ds-surface)",
                color: "var(--ds-text)",
                fontSize: 12,
                boxShadow: "var(--ds-shadow-panel)",
              }}
              labelStyle={{ color: "var(--ds-text)", fontWeight: 600 }}
            />
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{
                fontSize: 12,
                paddingTop: 8,
                color: "var(--ds-muted)",
              }}
            />
            <Bar
              dataKey="events"
              name="Approved events"
              fill="var(--accent-1)"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={!reducedMotion}
            />
            <Bar
              dataKey="registrations"
              name="Registrations"
              fill="var(--accent-2)"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={!reducedMotion}
            />
            <Bar
              dataKey="attendance"
              name="Attendance"
              fill="var(--accent-3)"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
              isAnimationActive={!reducedMotion}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium text-muted hover:text-ink">
          View data table
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Monthly trend data</caption>
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <th scope="col" className="py-2 pr-4 font-medium">Month</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Events</th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">
                  Registrations
                </th>
                <th scope="col" className="py-2 pr-4 text-right font-medium">Attendance</th>
                <th scope="col" className="py-2 text-right font-medium">
                  Verified activations
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.month} className="border-b border-line">
                  <td className="py-2 pr-4 tabular-nums text-ink">
                    {row.month}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums text-ink">
                    {row.events}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums text-ink">
                    {row.registrations}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums text-ink">
                    {row.attendance}
                  </td>
                  <td className="py-2 text-right tabular-nums text-ink">
                    {row.verifiedActivations}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
