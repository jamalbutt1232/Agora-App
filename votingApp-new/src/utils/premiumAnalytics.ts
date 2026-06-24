import type {
  AnalyticsBucket,
  BallotCatalogItem,
  PremiumAnalyticsCatalog,
  PremiumInsights,
} from "../services/politicianPremiumService";

/** Coerce unknown API values to a safe bucket array. */
export function asBucketArray(value: unknown): AnalyticsBucket[] {
  return Array.isArray(value) ? value : [];
}

export function safeBallotTitle(title: unknown, fallback = "—"): string {
  if (typeof title === "string" && title.trim().length > 0) {
    return title.trim();
  }
  return fallback;
}

export function normalizeBallotCatalogItems(value: unknown): BallotCatalogItem[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((row) => row && typeof row === "object")
    .map((row) => {
      const item = row as Partial<BallotCatalogItem>;
      return {
        ballotId: Number(item.ballotId ?? 0),
        title: safeBallotTitle(item.title, "Untitled"),
        endDate: item.endDate ?? null,
        status: item.status ?? null,
        responseCount: Number(item.responseCount ?? 0),
      };
    })
    .filter((item) => item.ballotId > 0);
}

export function normalizePremiumCatalog(data: Partial<PremiumAnalyticsCatalog> | null | undefined) {
  const votes = data?.votes;
  return {
    figureId: Number(data?.figureId ?? 0),
    politicianId: Number(data?.politicianId ?? 0),
    votes: {
      totalResponses: Number(votes?.totalResponses ?? 0),
      uniqueVoters: Number(votes?.uniqueVoters ?? 0),
      avgAge: votes?.avgAge ?? null,
      yesVotes: votes?.yesVotes ?? 0,
      noVotes: votes?.noVotes ?? 0,
    },
    consultations: normalizeBallotCatalogItems(data?.consultations),
    polls: normalizeBallotCatalogItems(data?.polls),
    privacyNote: data?.privacyNote,
    minBucketSize: data?.minBucketSize,
  };
}

export function normalizePremiumInsights(data: Partial<PremiumInsights> | null | undefined) {
  const summary = data?.summary;
  return {
    source: data?.source ?? "votes",
    figureId: Number(data?.figureId ?? 0),
    ballotId: data?.ballotId ?? null,
    period: data?.period ?? "weekly",
    territoryLevel: data?.territoryLevel ?? "province",
    summary: {
      totalResponses: Number(summary?.totalResponses ?? 0),
      uniqueVoters: Number(summary?.uniqueVoters ?? 0),
      avgAge: summary?.avgAge ?? null,
      yesVotes: summary?.yesVotes ?? 0,
      noVotes: summary?.noVotes ?? 0,
    },
    age: asBucketArray(data?.age),
    gender: asBucketArray(data?.gender),
    territory: asBucketArray(data?.territory),
    trends: asBucketArray(data?.trends),
    ratingDistribution: asBucketArray(data?.ratingDistribution),
    privacyNote: data?.privacyNote,
    minBucketSize: data?.minBucketSize,
  };
}

/** ISO week e.g. 2026-W26 → readable label; monthly 2026-06 → June 2026. */
export function formatPeriodLabel(
  period: string,
  t: (key: string, opts?: Record<string, unknown>) => string,
): string {
  const raw = String(period ?? "").trim();
  if (!raw || raw === "—") return raw || "—";

  const weekMatch = /^(\d{4})-W(\d{1,2})$/i.exec(raw);
  if (weekMatch) {
    return t("premium.periodWeek", { year: weekMatch[1], week: Number(weekMatch[2]) });
  }

  const monthMatch = /^(\d{4})-(\d{2})$/.exec(raw);
  if (monthMatch) {
    const monthIndex = Number(monthMatch[2]) - 1;
    const monthKeys = [
      "jan",
      "feb",
      "mar",
      "apr",
      "may",
      "jun",
      "jul",
      "aug",
      "sep",
      "oct",
      "nov",
      "dec",
    ] as const;
    const key = monthKeys[monthIndex];
    if (key) {
      return t(`premium.months.${key}`, { year: monthMatch[1] });
    }
  }

  return raw;
}

export function hasTrendChartData(points: { value: number; suppressed?: boolean }[]): boolean {
  return points.some((p) => p.value > 0);
}

export function hasVisibleTrendBuckets(rows: AnalyticsBucket[] | undefined): boolean {
  return (rows ?? []).some((row) => !row.hidden && (row.voteCount ?? 0) > 0);
}

export type PremiumViewState =
  | "citizen"
  | "not_verified"
  | "loading"
  | "error"
  | "locked"
  | "active";

export function resolvePremiumViewState(input: {
  isVerifiedPolitician: boolean;
  applicantLoading: boolean;
  statusLoading: boolean;
  statusError: boolean;
  premiumActive: boolean;
}): PremiumViewState {
  if (input.applicantLoading || input.statusLoading) {
    return "loading";
  }
  if (!input.isVerifiedPolitician) {
    return "citizen";
  }
  if (input.statusError) {
    return "error";
  }
  return input.premiumActive ? "active" : "locked";
}

export type BarChartItem = {
  label: string;
  value: number;
  suppressed?: boolean;
};

export function bucketToBarItem(
  row: AnalyticsBucket,
  labelKey: keyof AnalyticsBucket,
  insufficientLabel: string,
): BarChartItem {
  const hidden = row.hidden === true;
  const rawLabel = row[labelKey];
  const label =
    hidden || rawLabel == null || rawLabel === ""
      ? insufficientLabel
      : String(rawLabel);
  const value = hidden ? 0 : (row.voteCount ?? (row.yes ?? 0) + (row.no ?? 0));
  return { label, value, suppressed: hidden };
}

export function bucketsToBarItems(
  rows: AnalyticsBucket[] | undefined,
  labelKey: keyof AnalyticsBucket,
  insufficientLabel: string,
): BarChartItem[] {
  return asBucketArray(rows).map((row) => bucketToBarItem(row, labelKey, insufficientLabel));
}

export function hasVisibleBuckets(rows: AnalyticsBucket[] | undefined): boolean {
  return asBucketArray(rows).some((row) => !row.hidden);
}

export type LineChartPoint = {
  label: string;
  value: number;
  suppressed?: boolean;
};

export function bucketsToLinePoints(
  rows: AnalyticsBucket[] | undefined,
  insufficientLabel: string,
  formatLabel?: (period: string) => string,
): LineChartPoint[] {
  return asBucketArray(rows).map((row) => {
    const hidden = row.hidden === true;
    const period = String(row.period ?? "—");
    return {
      label: hidden ? insufficientLabel : formatLabel ? formatLabel(period) : period,
      value: hidden ? 0 : Number(row.voteCount ?? 0),
      suppressed: hidden,
    };
  });
}

export function bucketsToTerritoryItems(
  rows: AnalyticsBucket[] | undefined,
  insufficientLabel: string,
): BarChartItem[] {
  return asBucketArray(rows).map((row) => {
    const hidden = row.hidden === true;
    const label =
      row.provinceName ??
      row.cityName ??
      row.territoryName ??
      (hidden ? insufficientLabel : "—");
    return {
      label: hidden ? insufficientLabel : String(label),
      value: hidden ? 0 : (row.voteCount ?? 0),
      suppressed: hidden,
    };
  });
}

const GENDER_I18N: Record<string, string> = {
  M: "premium.genderMale",
  F: "premium.genderFemale",
  male: "premium.genderMale",
  female: "premium.genderFemale",
  unknown: "premium.genderUnknown",
};

export function translateGenderLabel(
  gender: string,
  t: (key: string) => string,
): string {
  const key = GENDER_I18N[gender] ?? GENDER_I18N[gender.toLowerCase()];
  return key ? t(key) : gender;
}
