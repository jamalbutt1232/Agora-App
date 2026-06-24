import { apiGet, apiJson } from "./client";

export type PremiumSummary = {
  premiumStatus: string;
  premiumActive: boolean;
  premiumExpiresAt?: string | null;
  locked: boolean;
  features: Record<string, boolean>;
};

export type AnalyticsBucket = {
  hidden?: boolean;
  voteCount?: number;
  yes?: number;
  no?: number;
  ageGroup?: string;
  gender?: string;
  provinceId?: number;
  provinceName?: string;
  cityId?: number;
  cityName?: string;
  period?: string;
  periodStart?: string;
};

export type DemographicsAnalytics = {
  figureId: number;
  age: AnalyticsBucket[];
  gender: AnalyticsBucket[];
};

export type TrendsAnalytics = {
  figureId: number;
  period: string;
  points: AnalyticsBucket[];
};

export type TerritoryAnalytics = {
  figureId: number;
  level: string;
  buckets: AnalyticsBucket[];
};

export type MapAnalytics = {
  level: string;
  minBucketSize: number;
  regions?: AnalyticsBucket[];
  municipalities?: AnalyticsBucket[];
};

export async function fetchPremiumSummary(token: string): Promise<PremiumSummary> {
  return apiGet<PremiumSummary>("/politician/analytics/summary", { token });
}

export async function refreshPremiumStatus(token: string): Promise<PremiumSummary> {
  const status = await apiGet<Omit<PremiumSummary, "locked" | "features">>(
    "/politician/premium/status",
    { token },
  );
  return {
    ...status,
    locked: !status.premiumActive,
    features: {
      demographics: status.premiumActive,
      territory: status.premiumActive,
      trends: status.premiumActive,
      map: status.premiumActive,
      export: status.premiumActive,
    },
  };
}

export async function completePremiumCheckout(
  token: string,
  sessionId: string,
): Promise<PremiumSummary> {
  const body = await apiGet<PremiumSummary & { ok?: boolean }>(
    `/politician/premium/complete?session_id=${encodeURIComponent(sessionId)}`,
    { token },
  );
  return {
    premiumStatus: body.premiumStatus ?? "active",
    premiumActive: body.premiumActive === true,
    premiumExpiresAt: body.premiumExpiresAt,
    locked: !body.premiumActive,
    features: {
      demographics: body.premiumActive === true,
      territory: body.premiumActive === true,
      trends: body.premiumActive === true,
      map: body.premiumActive === true,
      export: body.premiumActive === true,
    },
  };
}

export async function createPremiumCheckout(token: string): Promise<{ checkoutUrl: string }> {
  return apiJson<{ checkoutUrl: string }>("/politician/premium/checkout", { token });
}

export async function fetchDemographicsAnalytics(token: string): Promise<DemographicsAnalytics> {
  return apiGet<DemographicsAnalytics>("/politician/analytics/demographics", { token });
}

export async function fetchTrendsAnalytics(
  token: string,
  period: "weekly" | "monthly",
): Promise<TrendsAnalytics> {
  return apiGet<TrendsAnalytics>(`/politician/analytics/trends?period=${period}`, { token });
}

export async function fetchTerritoryAnalytics(
  token: string,
  level = "province",
): Promise<TerritoryAnalytics> {
  return apiGet<TerritoryAnalytics>(`/politician/analytics/territory?level=${level}`, { token });
}

export async function fetchMapAnalytics(
  token: string,
  level = "national",
  parentId?: number,
): Promise<MapAnalytics> {
  const qs = new URLSearchParams({ level });
  if (parentId != null) qs.set("parentId", String(parentId));
  return apiGet<MapAnalytics>(`/politician/analytics/map?${qs}`, { token });
}

export async function exportPremiumAnalytics(
  token: string,
  format: "csv" | "pdf",
): Promise<Blob> {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
  if (!base) throw new Error("NEXT_PUBLIC_API_BASE_URL is not set");
  const res = await fetch(`${base}/politician/analytics/export?format=${format}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? "Export failed");
  }
  return res.blob();
}
