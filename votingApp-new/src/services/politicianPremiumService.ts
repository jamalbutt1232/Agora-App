import { useQuery, useQueryClient } from "@tanstack/react-query";
import { File, Paths } from "expo-file-system";
import * as Linking from "expo-linking";
import * as Sharing from "expo-sharing";

import { appConfig } from "../constants/appConfig";
import { apiRoutes } from "../constants/apiRoutes";
import { apiClient } from "./apiClient";
import { getAuthToken } from "../store/authStore";
import { normalizePremiumCatalog, normalizePremiumInsights } from "../utils/premiumAnalytics";

export type PremiumSummary = {
  premiumStatus: string;
  premiumActive: boolean;
  premiumExpiresAt?: string | null;
  locked: boolean;
  features: {
    demographics: boolean;
    territory: boolean;
    trends: boolean;
    map: boolean;
    export: boolean;
  };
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
  territoryName?: string;
  period?: string;
  periodStart?: string;
  rating?: number | string;
  label?: string;
};

export type AnalyticsSource = "votes" | "consultation" | "poll";

export type BallotCatalogItem = {
  ballotId: number;
  title: string;
  endDate?: string | null;
  status?: string | null;
  responseCount: number;
};

export type AnalyticsSummary = {
  source?: string;
  totalResponses: number;
  uniqueVoters: number;
  avgAge?: number | null;
  yesVotes?: number;
  noVotes?: number;
  privacyNote?: string;
};

export type PremiumInsights = {
  source: AnalyticsSource;
  figureId: number;
  ballotId?: number | null;
  period: string;
  territoryLevel: string;
  summary: AnalyticsSummary;
  age: AnalyticsBucket[];
  gender: AnalyticsBucket[];
  territory: AnalyticsBucket[];
  trends: AnalyticsBucket[];
  ratingDistribution: AnalyticsBucket[];
  privacyNote?: string;
  minBucketSize?: number;
};

export type PremiumAnalyticsCatalog = {
  figureId: number;
  politicianId: number;
  votes: AnalyticsSummary;
  consultations: BallotCatalogItem[];
  polls: BallotCatalogItem[];
  privacyNote?: string;
  minBucketSize?: number;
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
  parentId?: number | null;
  minBucketSize: number;
  regions?: AnalyticsBucket[];
  municipalities?: AnalyticsBucket[];
};

function authHeaders() {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");
  return { Authorization: `Bearer ${token}` };
}

function apiError(data: unknown, status: number, fallback: string): Error {
  if (typeof data === "object" && data && "error" in data) {
    return new Error(String((data as { error: string }).error));
  }
  return new Error(`${fallback} (${status})`);
}

export async function fetchPremiumSummary(): Promise<PremiumSummary> {
  const { data, status } = await apiClient.get<unknown>(apiRoutes.politician.premiumSummary, {
    headers: authHeaders(),
    validateStatus: () => true,
  });
  if (status === 403) {
    throw apiError(data, status, "Verified politician profile required");
  }
  if (status !== 200) {
    throw apiError(data, status, "Request failed");
  }
  return data as PremiumSummary;
}

/** Source of truth for Premium subscription state (backend only). */
export async function fetchPremiumStatus(): Promise<PremiumSummary> {
  return refreshPremiumStatus();
}

export async function refreshPremiumStatus(): Promise<PremiumSummary> {
  const { data, status } = await apiClient.get<unknown>(apiRoutes.politician.premiumStatus, {
    headers: authHeaders(),
    validateStatus: () => true,
  });
  if (status !== 200) {
    throw apiError(data, status, "Status refresh failed");
  }
  const payload = data as Omit<PremiumSummary, "locked" | "features">;
  return {
    ...payload,
    locked: !payload.premiumActive,
    features: {
      demographics: payload.premiumActive,
      territory: payload.premiumActive,
      trends: payload.premiumActive,
      map: payload.premiumActive,
      export: payload.premiumActive,
    },
  };
}

export async function completePremiumCheckoutSession(sessionId: string): Promise<PremiumSummary> {
  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.politician.premiumCompleteSession,
    { sessionId },
    { headers: authHeaders(), validateStatus: () => true },
  );
  if (status !== 200) {
    throw apiError(data, status, "Premium confirmation failed");
  }
  const body = data as PremiumSummary & { ok?: boolean };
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

export async function startPremiumCheckout(): Promise<string> {
  const { data, status } = await apiClient.post<unknown>(
    `${apiRoutes.politician.premiumCheckout}?mobile=1`,
    {},
    { headers: authHeaders(), validateStatus: () => true },
  );
  if (status !== 200) {
    throw apiError(data, status, "Checkout failed");
  }
  const url = (data as { checkoutUrl?: string }).checkoutUrl;
  if (!url) throw new Error("Checkout URL missing");
  await Linking.openURL(url);
  return url;
}

export async function fetchPremiumAnalyticsCatalog(): Promise<PremiumAnalyticsCatalog> {
  const { data, status } = await apiClient.get<unknown>(apiRoutes.politician.analyticsCatalog, {
    headers: authHeaders(),
    validateStatus: () => true,
  });
  if (status === 403) throw new Error("Premium subscription required");
  if (status !== 200) throw apiError(data, status, "Catalog unavailable");
  return normalizePremiumCatalog(data as PremiumAnalyticsCatalog) as PremiumAnalyticsCatalog;
}

export async function fetchPremiumInsights(input: {
  source: AnalyticsSource;
  ballotId?: number | null;
  period: "weekly" | "monthly";
  territoryLevel: "province" | "municipality";
}): Promise<PremiumInsights> {
  const { data, status } = await apiClient.get<unknown>(apiRoutes.politician.analyticsInsights, {
    headers: authHeaders(),
    params: {
      source: input.source,
      period: input.period,
      territoryLevel: input.territoryLevel,
      ...(input.ballotId != null ? { ballotId: input.ballotId } : {}),
    },
    validateStatus: () => true,
  });
  if (status === 403) throw new Error("Premium subscription required");
  if (status !== 200) throw apiError(data, status, "Insights unavailable");
  return normalizePremiumInsights(data as PremiumInsights) as PremiumInsights;
}

export async function fetchDemographicsAnalytics(): Promise<DemographicsAnalytics> {
  const { data, status } = await apiClient.get<unknown>(apiRoutes.politician.analyticsDemographics, {
    headers: authHeaders(),
    validateStatus: () => true,
  });
  if (status === 403) throw new Error("Premium subscription required");
  if (status !== 200) throw apiError(data, status, "Analytics unavailable");
  return data as DemographicsAnalytics;
}

export async function fetchTrendsAnalytics(period: "weekly" | "monthly"): Promise<TrendsAnalytics> {
  const { data, status } = await apiClient.get<unknown>(apiRoutes.politician.analyticsTrends, {
    headers: authHeaders(),
    params: { period },
    validateStatus: () => true,
  });
  if (status === 403) throw new Error("Premium subscription required");
  if (status !== 200) throw apiError(data, status, "Trends unavailable");
  return data as TrendsAnalytics;
}

export async function fetchTerritoryAnalytics(level = "province"): Promise<TerritoryAnalytics> {
  const { data, status } = await apiClient.get<unknown>(apiRoutes.politician.analyticsTerritory, {
    headers: authHeaders(),
    params: { level },
    validateStatus: () => true,
  });
  if (status === 403) throw new Error("Premium subscription required");
  if (status !== 200) throw apiError(data, status, "Territory analytics unavailable");
  return data as TerritoryAnalytics;
}

export async function fetchMapAnalytics(level = "national", parentId?: number): Promise<MapAnalytics> {
  const { data, status } = await apiClient.get<unknown>(apiRoutes.politician.analyticsMap, {
    headers: authHeaders(),
    params: { level, parentId },
    validateStatus: () => true,
  });
  if (status === 403) throw new Error("Premium subscription required");
  if (status !== 200) throw apiError(data, status, "Map analytics unavailable");
  return data as MapAnalytics;
}

export async function exportPremiumAnalytics(format: "csv" | "pdf"): Promise<{ fileUri: string; shared: boolean }> {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");

  const base = appConfig.apiBaseUrl.replace(/\/$/, "");
  const res = await fetch(`${base}${apiRoutes.politician.analyticsExport}?format=${format}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error ?? "Export failed");
  }

  const buffer = await res.arrayBuffer();
  const ext = format === "pdf" ? "pdf" : "csv";
  const mime = format === "pdf" ? "application/pdf" : "text/csv";
  const filename = `agora-premium-analytics.${ext}`;
  const file = new File(Paths.cache, filename);
  if (file.exists) {
    file.delete();
  }
  file.create({ overwrite: true });
  file.write(new Uint8Array(buffer));

  let shared = false;
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: "Export Premium analytics" });
    shared = true;
  }
  return { fileUri: file.uri, shared };
}

export function usePremiumStatus(enabled = true) {
  return useQuery({
    queryKey: ["politician", "premium", "status"],
    queryFn: fetchPremiumStatus,
    enabled,
    staleTime: 30_000,
  });
}

/** @deprecated Prefer usePremiumStatus — summary adds feature flags but status endpoint is source of truth. */
export function usePremiumSummary(enabled = true) {
  return usePremiumStatus(enabled);
}

export function usePremiumAnalyticsCatalog(enabled: boolean) {
  return useQuery({
    queryKey: ["politician", "analytics", "catalog"],
    queryFn: fetchPremiumAnalyticsCatalog,
    enabled,
  });
}

export function usePremiumInsights(
  input: {
    source: AnalyticsSource;
    ballotId?: number | null;
    period: "weekly" | "monthly";
    territoryLevel: "province" | "municipality";
  },
  enabled: boolean,
) {
  return useQuery({
    queryKey: [
      "politician",
      "analytics",
      "insights",
      input.source,
      input.ballotId ?? "all",
      input.period,
      input.territoryLevel,
    ],
    queryFn: () => fetchPremiumInsights(input),
    enabled,
  });
}

export function useDemographicsAnalytics(enabled: boolean) {
  return useQuery({
    queryKey: ["politician", "analytics", "demographics"],
    queryFn: fetchDemographicsAnalytics,
    enabled,
  });
}

export function useTrendsAnalytics(period: "weekly" | "monthly", enabled: boolean) {
  return useQuery({
    queryKey: ["politician", "analytics", "trends", period],
    queryFn: () => fetchTrendsAnalytics(period),
    enabled,
  });
}

export function useTerritoryAnalytics(level: string, enabled: boolean) {
  return useQuery({
    queryKey: ["politician", "analytics", "territory", level],
    queryFn: () => fetchTerritoryAnalytics(level),
    enabled,
  });
}

export function useMapAnalytics(level: string, parentId: number | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["politician", "analytics", "map", level, parentId],
    queryFn: () => fetchMapAnalytics(level, parentId),
    enabled,
  });
}

export function invalidatePremiumQueries(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["politician", "premium"] });
  void queryClient.invalidateQueries({ queryKey: ["politician", "analytics"] });
}

export async function syncPremiumAfterCheckout(
  queryClient: ReturnType<typeof useQueryClient>,
  sessionId: string,
): Promise<PremiumSummary> {
  const status = await completePremiumCheckoutSession(sessionId);
  invalidatePremiumQueries(queryClient);
  queryClient.setQueryData(["politician", "premium", "status"], status);
  return status;
}
