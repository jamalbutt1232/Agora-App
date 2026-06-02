import type { TrendRow, VoteFrequencyRow } from "../services/publicFigureService";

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

/** Merge trend rows by `recordDate` (likes = answer 1, dislikes = answer 0), sorted by date. */
export function trendRowsToMerged(
  rows: TrendRow[],
): { date: string; likes: number; dislikes: number }[] {
  const map = new Map<string, { likes: number; dislikes: number }>();
  for (const r of rows) {
    const d = r.recordDate ?? "";
    if (!d) continue;
    const cur = map.get(d) ?? { likes: 0, dislikes: 0 };
    const ans = Number(r.answer);
    const f = Number(r.frequency) || 0;
    if (ans === 1) cur.likes += f;
    else if (ans === 0) cur.dislikes += f;
    map.set(d, cur);
  }
  return [...map.entries()]
    .map(([date, v]) => ({ date, likes: v.likes, dislikes: v.dislikes }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
