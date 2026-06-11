import { describe, expect, it } from "vitest";

import type { TrendRow } from "../services/publicFigureService";
import {
  buildIntegerYTicks,
  buildWeekdayChartPoints,
  currentWeekRange,
  maxDayVoteTotal,
  previousWeekRange,
  stackedBarHeightsForDay,
  summaryForWeekPoints,
  trendRowsToMerged,
  trendSummaryFromPoints,
  weekdayRangeMonSun,
  voteTallies,
} from "../utils/publicFigureCharts";

describe("trendRowsToMerged", () => {
  it("merges likes and dislikes on the same day", () => {
    const rows: TrendRow[] = [
      { recordDate: "2026-06-01", answer: 1, frequency: 4 },
      { recordDate: "2026-06-01", answer: 0, frequency: 2 },
    ];
    expect(trendRowsToMerged(rows)).toEqual([
      { date: "2026-06-01", likes: 4, dislikes: 2 },
    ]);
  });

  it("does not double-count duplicate API rows for the same date and answer", () => {
    const rows: TrendRow[] = [
      { recordDate: "2026-06-10", answer: 1, frequency: 5 },
      { recordDate: "2026-06-10", answer: 1, frequency: 5 },
      { recordDate: "2026-06-10", answer: 0, frequency: 3 },
      { recordDate: "2026-06-10", answer: 0, frequency: 3 },
    ];
    expect(trendRowsToMerged(rows)).toEqual([
      { date: "2026-06-10", likes: 5, dislikes: 3 },
    ]);
  });

  it("uses the higher frequency when duplicate rows differ (live update wins)", () => {
    const rows: TrendRow[] = [
      { recordDate: "2026-06-10", answer: 1, frequency: 4 },
      { recordDate: "2026-06-10", answer: 1, frequency: 7 },
    ];
    expect(trendRowsToMerged(rows)).toEqual([
      { date: "2026-06-10", likes: 7, dislikes: 0 },
    ]);
  });

  it("fills missing answer type with 0 for that day", () => {
    const rows: TrendRow[] = [
      { recordDate: "2026-06-02", answer: 1, frequency: 3 },
    ];
    expect(trendRowsToMerged(rows)).toEqual([
      { date: "2026-06-02", likes: 3, dislikes: 0 },
    ]);
  });

  it("sorts dates ascending", () => {
    const rows: TrendRow[] = [
      { recordDate: "2026-06-03", answer: 1, frequency: 1 },
      { recordDate: "2026-06-01", answer: 1, frequency: 2 },
    ];
    expect(trendRowsToMerged(rows).map((p) => p.date)).toEqual([
      "2026-06-01",
      "2026-06-03",
    ]);
  });
});

describe("voteTallies", () => {
  it("counts every vote and separates golden votes from likes", () => {
    const tallies = voteTallies([
      { answer: 1, frequency: 5, isGolden: 0 },
      { answer: 1, frequency: 2, isGolden: 1 },
      { answer: 0, frequency: 3, isGolden: 0 },
    ]);
    expect(tallies).toMatchObject({
      likes: 5,
      dislikes: 3,
      goldenVotes: 2,
      total: 8,
    });
  });
});

describe("buildIntegerYTicks", () => {
  it("returns whole numbers only", () => {
    expect(buildIntegerYTicks(0)).toEqual([0, 1]);
    expect(buildIntegerYTicks(3)).toEqual([0, 1, 2, 3]);
    expect(buildIntegerYTicks(7).every(Number.isInteger)).toBe(true);
  });
});

describe("trendSummaryFromPoints", () => {
  it("uses the latest snapshot for summary totals", () => {
    expect(
      trendSummaryFromPoints([
        { date: "2026-06-01", likes: 2, dislikes: 1 },
        { date: "2026-06-02", likes: 5, dislikes: 3 },
      ]),
    ).toEqual({ likes: 5, dislikes: 3, total: 8 });
  });
});

describe("weekday chart helpers", () => {
  it("builds Mon–Sun slots with zeros for missing days", () => {
    const mon = new Date("2026-06-08T12:00:00");
    const weekdays = weekdayRangeMonSun(mon);
    expect(weekdays).toHaveLength(7);
    const points = buildWeekdayChartPoints(
      [{ date: weekdays[0]!, likes: 7, dislikes: 3 }],
      weekdays,
    );
    expect(points[0]).toEqual({ date: weekdays[0], likes: 7, dislikes: 3 });
    expect(points[1]).toEqual({ date: weekdays[1], likes: 0, dislikes: 0 });
    expect(points[6]).toEqual({ date: weekdays[6], likes: 0, dislikes: 0 });
  });

  it("previous week range is 7 days before current week", () => {
    const ref = new Date("2026-06-10T12:00:00");
    const current = currentWeekRange(ref);
    const previous = previousWeekRange(ref);
    expect(previous.end < current.start).toBe(true);
    expect(currentWeekRange(ref).end > current.start).toBe(true);
  });

  it("summaryForWeekPoints uses last weekday with votes", () => {
    expect(
      summaryForWeekPoints([
        { date: "2026-06-08", likes: 0, dislikes: 0 },
        { date: "2026-06-09", likes: 4, dislikes: 1 },
        { date: "2026-06-10", likes: 0, dislikes: 0 },
      ]),
    ).toEqual({ likes: 4, dislikes: 1, total: 5 });
  });
});

describe("stackedBarHeightsForDay", () => {
  const maxBarHeight = 200;

  it("scales bar height by daily total relative to the week max", () => {
    const small = stackedBarHeightsForDay(1, 0, 10, maxBarHeight);
    const large = stackedBarHeightsForDay(8, 2, 10, maxBarHeight);

    expect(small.totalHeight).toBeCloseTo(20);
    expect(large.totalHeight).toBeCloseTo(200);
    expect(large.totalHeight / small.totalHeight).toBeCloseTo(10);
  });

  it("splits stacked segments by each vote type share of the day total", () => {
    const bar = stackedBarHeightsForDay(6, 4, 10, maxBarHeight);

    expect(bar.likeHeight).toBeCloseTo(120);
    expect(bar.dislikeHeight).toBeCloseTo(80);
    expect(bar.totalHeight).toBeCloseTo(200);
  });

  it("uses a fixed placeholder height for zero-vote days", () => {
    expect(
      stackedBarHeightsForDay(0, 0, 10, maxBarHeight, 8),
    ).toEqual({
      totalHeight: 8,
      likeHeight: 0,
      dislikeHeight: 0,
    });
  });

  it("maxDayVoteTotal ignores zero days", () => {
    expect(
      maxDayVoteTotal([
        { date: "2026-06-08", likes: 0, dislikes: 0 },
        { date: "2026-06-09", likes: 3, dislikes: 2 },
        { date: "2026-06-10", likes: 1, dislikes: 0 },
      ]),
    ).toBe(5);
  });
});
