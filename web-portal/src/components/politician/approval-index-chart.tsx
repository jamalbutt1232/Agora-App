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
  approvalPercent: number;
  likes?: number;
  dislikes?: number;
};

type Props = {
  points?: TrendPoint[];
  loading?: boolean;
  currentApprovalPercent?: number | null;
};

/** Live approval index trend — daily like share (%). */
export function ApprovalIndexChart({ points, loading, currentApprovalPercent }: Props) {
  if (loading) {
    return (
      <p className="py-12 text-center text-sm text-muted-foreground">Loading approval index…</p>
    );
  }

  if (!points || points.length === 0) {
    return (
      <div className="py-12 text-center text-sm text-muted-foreground">
        {currentApprovalPercent != null ? (
          <p className="text-lg font-semibold text-foreground">
            Current approval: {currentApprovalPercent}%
          </p>
        ) : null}
        <p className="mt-2">No trend data yet. Votes will appear here as citizens evaluate your profile.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {currentApprovalPercent != null ? (
        <p className="text-sm text-muted-foreground">
          Current approval:{" "}
          <span className="font-semibold text-foreground">{currentApprovalPercent}%</span>
        </p>
      ) : null}
      <div className="h-[280px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={points}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey="label" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} unit="%" />
            <Tooltip
              formatter={(value) => [
                `${Number(value ?? 0)}%`,
                "Approval",
              ]}
            />
            <Line
              type="monotone"
              dataKey="approvalPercent"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              dot={{ r: 3 }}
              name="Approval"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
