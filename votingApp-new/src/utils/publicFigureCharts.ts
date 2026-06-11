import type { TrendRow, VoteFrequencyRow } from "../services/publicFigureService";

export type TrendChartPoint = {
  date: string;
  likes: number;
  dislikes: number;
};

export type TrendChartSummary = {
  likes: number;
  dislikes: number;
  total: number;
};

function isGoldenRow(v: VoteFrequencyRow): boolean {
  const g = v.isGolden;
  return g === 1 || g === true || g === "1";
}

export function voteTallies(votes: VoteFrequencyRow[]) {
  let likes = 0;
  let dislikes = 0;
  let goldenVotes = 0;
  for (const v of votes) {
    if (isGoldenRow(v)) {
      goldenVotes += v.frequency;
      continue;
    }
    const a = Number(v.answer);
    if (a === 1) likes += v.frequency;
    else if (a === 0) dislikes += v.frequency;
  }
  const total = likes + dislikes;
  const approvalPct =
    total === 0 ? null : Math.round((likes / total) * 1000) / 10;
  return { likes, dislikes, goldenVotes, total, approvalPct };
}

function normalizeTrendDate(raw: unknown): string {
  if (raw == null) return "";
  const s = String(raw).trim();
  if (!s) return "";
  if (s.length >= 10) return s.slice(0, 10);
  return s;
}

function trendAnswerValue(raw: unknown): 0 | 1 | null {
  if (raw === 1 || raw === true || raw === "1") return 1;
  if (raw === 0 || raw === false || raw === "0") return 0;
  const n = Number(raw);
  if (n === 1) return 1;
  if (n === 0) return 0;
  return null;
}

function isGoldenTrendRow(row: TrendRow): boolean {
  const g = row.isGolden ?? row.isGoldenvote ?? row.isGoldenVote;
  return g === 1 || g === true || g === "1";
}

/**
 * Merge trend rows by date (likes = answer 1, dislikes = answer 0).
 * Uses max frequency per (date, answer) so UNION ALL duplicates from the API
 * (voteHistory + today's totalVotes) are not double-counted.
 */
export function trendRowsToMerged(rows: TrendRow[]): TrendChartPoint[] {
  const byDateAnswer = new Map<string, number>();

  for (const r of rows) {
    if (isGoldenTrendRow(r)) continue;
    const date = normalizeTrendDate(r.recordDate);
    const ans = trendAnswerValue(r.answer);
    if (!date || ans === null) continue;
    const key = `${date}|${ans}`;
    const f = Math.max(0, Math.round(Number(r.frequency) || 0));
    byDateAnswer.set(key, Math.max(byDateAnswer.get(key) ?? 0, f));
  }

  const dates = new Set<string>();
  for (const key of byDateAnswer.keys()) {
    dates.add(key.split("|")[0]!);
  }

  return [...dates]
    .sort((a, b) => a.localeCompare(b))
    .map((date) => ({
      date,
      likes: byDateAnswer.get(`${date}|1`) ?? 0,
      dislikes: byDateAnswer.get(`${date}|0`) ?? 0,
    }));
}

/** Summary from the latest trend snapshot (fallback when live totals unavailable). */
export function trendSummaryFromPoints(
  points: TrendChartPoint[],
): TrendChartSummary {
  if (points.length === 0) {
    return { likes: 0, dislikes: 0, total: 0 };
  }
  const latest = points[points.length - 1]!;
  return {
    likes: latest.likes,
    dislikes: latest.dislikes,
    total: latest.likes + latest.dislikes,
  };
}

/** Integer Y-axis ticks — whole numbers only, capped for readability. */
export function buildIntegerYTicks(maxValue: number): number[] {
  const max = Math.max(0, Math.round(maxValue));
  if (max === 0) return [0, 1];
  if (max <= 5) {
    return Array.from({ length: max + 1 }, (_, i) => i);
  }
  if (max <= 10) {
    return [0, 2, 4, 6, 8, 10].filter((t) => t <= max).concat(max === 10 ? [] : [max]);
  }
  const roughStep = Math.ceil(max / 5);
  const step = roughStep <= 1 ? 1 : roughStep;
  const ticks = new Set<number>([0]);
  for (let v = step; v < max; v += step) {
    ticks.add(v);
  }
  ticks.add(max);
  return [...ticks].sort((a, b) => a - b);
}

/** Short axis label for a YYYY-MM-DD date. */
export function formatTrendAxisDate(isoDate: string, locale?: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  if (!Number.isFinite(d.getTime())) {
    return isoDate.length >= 10 ? isoDate.slice(5, 10).replace("-", "/") : isoDate;
  }
  return d.toLocaleDateString(locale, { month: "short", day: "numeric" });
}

export type TrendRangePreset = "current_week" | "previous_week" | "custom";

export type TrendDateRange = {
  start: string;
  end: string;
};

/** Local calendar date as YYYY-MM-DD. */
export function isoDateLocal(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Monday 12:00 local time for the week containing `d`. */
export function startOfWeekMonday(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0);
  const weekday = copy.getDay();
  const diff = weekday === 0 ? -6 : 1 - weekday;
  copy.setDate(copy.getDate() + diff);
  return copy;
}

/** ISO dates Mon–Sun (7 days) for the week starting on `weekMonday`. */
export function weekdayRangeMonSun(weekMonday: Date): string[] {
  const out: string[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(weekMonday);
    day.setDate(day.getDate() + i);
    out.push(isoDateLocal(day));
  }
  return out;
}

/** @deprecated Use weekdayRangeMonSun */
export const weekdayRangeMonFri = weekdayRangeMonSun;

export function currentWeekRange(reference = new Date()): TrendDateRange {
  const mon = startOfWeekMonday(reference);
  const sun = new Date(mon);
  sun.setDate(sun.getDate() + 6);
  return { start: isoDateLocal(mon), end: isoDateLocal(sun) };
}

/** @deprecated Use currentWeekRange */
export const currentWeekMonFriRange = currentWeekRange;

export function previousWeekRange(reference = new Date()): TrendDateRange {
  const mon = startOfWeekMonday(reference);
  mon.setDate(mon.getDate() - 7);
  const sun = new Date(mon);
  sun.setDate(sun.getDate() + 6);
  return { start: isoDateLocal(mon), end: isoDateLocal(sun) };
}

/** @deprecated Use previousWeekRange */
export const previousWeekMonFriRange = previousWeekRange;

/** Mon–Sun of the week containing `anchorDate` (YYYY-MM-DD). */
export function weekRangeContaining(anchorDate: string): TrendDateRange {
  const d = new Date(`${anchorDate}T12:00:00`);
  if (!Number.isFinite(d.getTime())) {
    return currentWeekRange();
  }
  return currentWeekRange(d);
}

/** @deprecated Use weekRangeContaining */
export const weekMonFriContaining = weekRangeContaining;

export function weekdayShortLabel(isoDate: string, locale?: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  if (!Number.isFinite(d.getTime())) return isoDate;
  return d.toLocaleDateString(locale, { weekday: "short" });
}

/** Map API trend points onto fixed Mon–Sun slots (0 when missing). */
export function buildWeekdayChartPoints(
  allPoints: TrendChartPoint[],
  weekdays: string[],
): TrendChartPoint[] {
  const map = new Map(allPoints.map((p) => [p.date, p]));
  return weekdays.map(
    (date) => map.get(date) ?? { date, likes: 0, dislikes: 0 },
  );
}

/** End-of-range snapshot summary (last day with votes, else Sunday). */
export function summaryForWeekPoints(
  points: TrendChartPoint[],
): TrendChartSummary {
  if (points.length === 0) {
    return { likes: 0, dislikes: 0, total: 0 };
  }
  for (let i = points.length - 1; i >= 0; i--) {
    const p = points[i]!;
    if (p.likes + p.dislikes > 0) {
      return {
        likes: p.likes,
        dislikes: p.dislikes,
        total: p.likes + p.dislikes,
      };
    }
  }
  const last = points[points.length - 1]!;
  return {
    likes: last.likes,
    dislikes: last.dislikes,
    total: last.likes + last.dislikes,
  };
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function parseIsoDateInput(raw: string): string | null {
  const s = raw.trim();
  if (!ISO_DATE_RE.test(s)) return null;
  const d = new Date(`${s}T12:00:00`);
  return Number.isFinite(d.getTime()) ? s : null;
}

export type StackedBarHeights = {
  totalHeight: number;
  likeHeight: number;
  dislikeHeight: number;
};

/** Highest daily vote total in a set of chart points (for bar scaling). */
export function maxDayVoteTotal(points: TrendChartPoint[]): number {
  let max = 0;
  for (const p of points) {
    const total = p.likes + p.dislikes;
    if (total > max) max = total;
  }
  return max;
}

/**
 * Pixel heights for one stacked bar: total scales to maxDayTotal;
 * like/dislike segments are proportional shares of that day's votes.
 * Zero-vote days use a fixed placeholder height only.
 */
export function stackedBarHeightsForDay(
  likes: number,
  dislikes: number,
  maxDayTotal: number,
  maxBarHeight: number,
  minZeroBarHeight = 8,
): StackedBarHeights {
  const total = Math.max(0, likes) + Math.max(0, dislikes);
  if (total === 0) {
    return {
      totalHeight: minZeroBarHeight,
      likeHeight: 0,
      dislikeHeight: 0,
    };
  }

  const scaleMax = maxDayTotal > 0 ? maxDayTotal : total;
  const likeHeight = (likes / scaleMax) * maxBarHeight;
  const dislikeHeight = (dislikes / scaleMax) * maxBarHeight;

  return {
    totalHeight: likeHeight + dislikeHeight,
    likeHeight,
    dislikeHeight,
  };
}
