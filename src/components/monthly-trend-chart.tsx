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
  if (data.length === 0) {
    return (
      <p className="text-sm text-neutral-600">
        No dated activity in this range.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e5e5e5"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={{ stroke: "#e5e5e5" }}
              tick={{ fontSize: 11, fill: "#737373" }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: "#737373" }}
              width={32}
            />
            <Tooltip
              cursor={{ fill: "rgba(0,0,0,0.04)" }}
              contentStyle={{
                borderRadius: 12,
                border: "1px solid #e5e5e5",
                fontSize: 12,
                boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
              }}
              labelStyle={{ color: "#171717", fontWeight: 600 }}
            />
            <Legend
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
            />
            <Bar
              dataKey="events"
              name="Approved events"
              fill="#171717"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              dataKey="registrations"
              name="Registrations"
              fill="#737373"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
            <Bar
              dataKey="attendance"
              name="Attendance"
              fill="#a3a3a3"
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium text-neutral-600 hover:text-neutral-900">
          View data table
        </summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500">
                <th className="py-2 pr-4 font-medium">Month</th>
                <th className="py-2 pr-4 text-right font-medium">Events</th>
                <th className="py-2 pr-4 text-right font-medium">
                  Registrations
                </th>
                <th className="py-2 pr-4 text-right font-medium">Attendance</th>
                <th className="py-2 text-right font-medium">
                  Verified activations
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.month} className="border-b border-neutral-100">
                  <td className="py-2 pr-4 tabular-nums text-neutral-700">
                    {row.month}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                    {row.events}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                    {row.registrations}
                  </td>
                  <td className="py-2 pr-4 text-right tabular-nums text-neutral-700">
                    {row.attendance}
                  </td>
                  <td className="py-2 text-right tabular-nums text-neutral-700">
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
