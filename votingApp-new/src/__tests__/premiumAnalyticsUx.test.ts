import { describe, expect, it } from "vitest";

import {
  asBucketArray,
  bucketsToLinePoints,
  formatPeriodLabel,
  hasTrendChartData,
  hasVisibleTrendBuckets,
  normalizeBallotCatalogItems,
  normalizePremiumCatalog,
  normalizePremiumInsights,
  safeBallotTitle,
} from "../utils/premiumAnalytics";

const t = (key: string, opts?: Record<string, unknown>) => {
  if (key === "premium.periodWeek" && opts) {
    return `Week ${opts.week}, ${opts.year}`;
  }
  if (key.startsWith("premium.months.") && opts) {
    return `${key} ${opts.year}`;
  }
  return key;
};

describe("premium analytics safety", () => {
  it("coerces undefined to empty bucket array", () => {
    expect(asBucketArray(undefined)).toEqual([]);
    expect(asBucketArray(null)).toEqual([]);
    expect(asBucketArray({})).toEqual([]);
  });

  it("normalizes poll catalog with null polls", () => {
    const catalog = normalizePremiumCatalog({
      figureId: 1,
      politicianId: 2,
      votes: undefined,
      polls: null,
      consultations: undefined,
    });
    expect(catalog.votes.totalResponses).toBe(0);
    expect(catalog.polls).toEqual([]);
    expect(catalog.consultations).toEqual([]);
  });

  it("normalizes insights with undefined arrays", () => {
    const insights = normalizePremiumInsights({
      summary: undefined,
      gender: null,
      trends: undefined,
      ratingDistribution: null,
    });
    expect(insights.gender).toEqual([]);
    expect(insights.trends).toEqual([]);
    expect(insights.ratingDistribution).toEqual([]);
    expect(insights.summary.totalResponses).toBe(0);
  });

  it("handles ballot items with missing title", () => {
    const items = normalizeBallotCatalogItems([
      { ballotId: 5, title: null, responseCount: 2 },
      { ballotId: 0, title: "Skip" },
    ]);
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe("Untitled");
    expect(safeBallotTitle(undefined)).toBe("—");
  });
});

describe("premium trend charts", () => {
  it("formats ISO week labels", () => {
    expect(formatPeriodLabel("2026-W26", t)).toBe("Week 26, 2026");
  });

  it("builds line points from one trend bucket", () => {
    const points = bucketsToLinePoints(
      [{ period: "2026-W10", voteCount: 3, hidden: false }],
      "Hidden",
      (p) => formatPeriodLabel(p, t),
    );
    expect(points).toHaveLength(1);
    expect(points[0].value).toBe(3);
    expect(hasTrendChartData(points)).toBe(true);
  });

  it("returns no trend when all buckets hidden or zero", () => {
    const points = bucketsToLinePoints(
      [{ period: "2026-W10", voteCount: 0, hidden: true }],
      "Hidden",
    );
    expect(hasTrendChartData(points)).toBe(false);
    expect(hasVisibleTrendBuckets([{ hidden: true, voteCount: 0 }])).toBe(false);
  });

  it("handles undefined trends for poll analytics", () => {
    const points = bucketsToLinePoints(undefined, "Hidden");
    expect(points).toEqual([]);
    expect(hasTrendChartData(points)).toBe(false);
  });
});

describe("premium home section navigation", () => {
  it("recognizes all home menu sections and title keys", async () => {
    const { isPremiumAnalyticsSection, titleKeyForSection } = await import(
      "../types/premiumNavigation"
    );
    const sections = ["votes", "consultations", "polls", "map", "exports"] as const;
    for (const section of sections) {
      expect(isPremiumAnalyticsSection(section)).toBe(true);
      expect(titleKeyForSection(section)).toMatch(/^premium\.home/);
    }
  });
});

describe("map analytics hidden buckets", () => {
  it("separates hidden rows from visible vote totals", () => {
    const rows = [
      { provinceName: "Lazio", voteCount: 10, hidden: false },
      { provinceName: "Hidden", voteCount: 0, hidden: true },
    ];
    const visible = asBucketArray(rows).filter((r) => !r.hidden);
    const hiddenCount = rows.length - visible.length;
    const total = visible.reduce((s, r) => s + (r.voteCount ?? 0), 0);
    expect(visible).toHaveLength(1);
    expect(hiddenCount).toBe(1);
    expect(total).toBe(10);
  });
});
