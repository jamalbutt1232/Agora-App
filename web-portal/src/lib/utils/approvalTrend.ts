export type DashboardTrendRow = {
  recordDate?: string;
  answer?: number | string | boolean | null;
  frequency?: number;
  isGolden?: number | boolean | string | null;
  isGoldenvote?: number | boolean | string | null;
};

export type ApprovalTrendPoint = {
  label: string;
  approvalPercent: number;
  likes: number;
  dislikes: number;
};

function trendAnswerValue(raw: unknown): 0 | 1 | null {
  if (raw === 1 || raw === true || raw === "1") return 1;
  if (raw === 0 || raw === false || raw === "0") return 0;
  const n = Number(raw);
  if (n === 1) return 1;
  if (n === 0) return 0;
  return null;
}

function isGoldenRow(row: DashboardTrendRow): boolean {
  const g = row.isGolden ?? row.isGoldenvote;
  return g === 1 || g === true || g === "1";
}

function formatTrendLabel(recordDate: string): string {
  const iso = recordDate.slice(0, 10);
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  } catch {
    return iso;
  }
}

/** Merge voteHistory rows into daily approval % (matches mobile trend chart semantics). */
export function dashboardTrendToApprovalPoints(
  rows: DashboardTrendRow[] | undefined | null,
): ApprovalTrendPoint[] {
  if (!rows?.length) return [];

  const byDateAnswer = new Map<string, number>();
  for (const row of rows) {
    if (isGoldenRow(row)) continue;
    const date = String(row.recordDate ?? "").trim().slice(0, 10);
    const ans = trendAnswerValue(row.answer);
    if (!date || ans === null) continue;
    const key = `${date}|${ans}`;
    const freq = Math.max(0, Math.round(Number(row.frequency) || 0));
    byDateAnswer.set(key, Math.max(byDateAnswer.get(key) ?? 0, freq));
  }

  const dates = [...new Set([...byDateAnswer.keys()].map((k) => k.split("|")[0]!))].sort();
  return dates.map((date) => {
    const likes = byDateAnswer.get(`${date}|1`) ?? 0;
    const dislikes = byDateAnswer.get(`${date}|0`) ?? 0;
    const total = likes + dislikes;
    const approvalPercent =
      total === 0 ? 0 : Math.round((likes / total) * 1000) / 10;
    return {
      label: formatTrendLabel(date),
      approvalPercent,
      likes,
      dislikes,
    };
  });
}
