import { describe, expect, it } from "vitest";

import { dashboardTrendToApprovalPoints } from "./approvalTrend";

describe("dashboardTrendToApprovalPoints", () => {
  it("computes daily approval percent from vote history rows", () => {
    const points = dashboardTrendToApprovalPoints([
      { recordDate: "2026-03-01", answer: 1, frequency: 8 },
      { recordDate: "2026-03-01", answer: 0, frequency: 2 },
      { recordDate: "2026-03-02", answer: 1, frequency: 5 },
      { recordDate: "2026-03-02", answer: 0, frequency: 5 },
    ]);
    expect(points).toHaveLength(2);
    expect(points[0]?.approvalPercent).toBe(80);
    expect(points[1]?.approvalPercent).toBe(50);
  });

  it("ignores golden votes", () => {
    const points = dashboardTrendToApprovalPoints([
      { recordDate: "2026-03-01", answer: 1, frequency: 3, isGolden: 1 },
      { recordDate: "2026-03-01", answer: 0, frequency: 1 },
    ]);
    expect(points[0]?.likes).toBe(0);
    expect(points[0]?.dislikes).toBe(1);
  });

  it("returns empty for missing data", () => {
    expect(dashboardTrendToApprovalPoints(undefined)).toEqual([]);
    expect(dashboardTrendToApprovalPoints([])).toEqual([]);
  });
});
