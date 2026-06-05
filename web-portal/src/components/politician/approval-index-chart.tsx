"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const placeholderData = [
  { date: "Mon", approval: 62 },
  { date: "Tue", approval: 64 },
  { date: "Wed", approval: 61 },
  { date: "Thu", approval: 68 },
  { date: "Fri", approval: 71 },
  { date: "Sat", approval: 69 },
  { date: "Sun", approval: 72 },
];

/** Placeholder until GET /politician/approval-trend is available. */
export function ApprovalIndexChart() {
  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={placeholderData}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="approval"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ r: 3 }}
            name="Approval %"
          />
        </LineChart>
      </ResponsiveContainer>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Sample data — connect politician analytics API for live figures.
      </p>
    </div>
  );
}
