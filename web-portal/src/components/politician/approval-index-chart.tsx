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

export type TrendPoint = {
  label: string;
  votes: number;
};

type Props = {
  points?: TrendPoint[];
  loading?: boolean;
};

/** Live Premium trends — empty state when no data or locked. */
export function ApprovalIndexChart({ points, loading }: Props) {
  if (loading) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">Loading trends…</p>
    );
  }

  if (!points || points.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">
        No trend data yet, or buckets are suppressed for privacy. Unlock Premium analytics for
        weekly and monthly vote trends.
      </p>
    );
  }

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="votes"
            stroke="hsl(var(--primary))"
            strokeWidth={2}
            dot={{ r: 3 }}
            name="Votes"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
