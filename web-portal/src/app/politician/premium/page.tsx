"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoadingBlock, ErrorState } from "@/components/common/state-messages";
import {
  createPremiumCheckout,
  exportPremiumAnalytics,
  fetchDemographicsAnalytics,
  fetchMapAnalytics,
  fetchPremiumSummary,
  fetchTrendsAnalytics,
  type AnalyticsBucket,
  type DemographicsAnalytics,
  type MapAnalytics,
  type PremiumSummary,
  type TrendsAnalytics,
} from "@/lib/api/premium";
import { getPoliticianToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";

function visibleBuckets(rows: AnalyticsBucket[]): AnalyticsBucket[] {
  return rows.filter((r) => !r.hidden);
}

export default function PoliticianPremiumPage() {
  const [summary, setSummary] = useState<PremiumSummary | null>(null);
  const [demographics, setDemographics] = useState<DemographicsAnalytics | null>(null);
  const [trends, setTrends] = useState<TrendsAnalytics | null>(null);
  const [mapData, setMapData] = useState<MapAnalytics | null>(null);
  const [trendPeriod, setTrendPeriod] = useState<"weekly" | "monthly">("weekly");
  const [selectedProvince, setSelectedProvince] = useState<{
    id: number;
    name: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  const loadAnalytics = useCallback(async (token: string) => {
    const [demo, map, trend] = await Promise.all([
      fetchDemographicsAnalytics(token),
      fetchMapAnalytics(token, "national"),
      fetchTrendsAnalytics(token, trendPeriod),
    ]);
    setDemographics(demo);
    setMapData(map);
    setTrends(trend);
  }, [trendPeriod]);

  useEffect(() => {
    const token = getPoliticianToken();
    if (!token) {
      setLoading(false);
      return;
    }
    fetchPremiumSummary(token)
      .then(async (s) => {
        setSummary(s);
        if (!s.locked) {
          await loadAnalytics(token);
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [loadAnalytics]);

  useEffect(() => {
    const token = getPoliticianToken();
    if (!token || summary?.locked) return;
    fetchTrendsAnalytics(token, trendPeriod)
      .then(setTrends)
      .catch(() => setTrends(null));
  }, [trendPeriod, summary?.locked]);

  async function drillProvince(provinceId: number, provinceName: string) {
    const token = getPoliticianToken();
    if (!token) return;
    setActing(true);
    setError(null);
    try {
      const detail = await fetchMapAnalytics(token, "province", provinceId);
      setSelectedProvince({ id: provinceId, name: provinceName });
      setMapData(detail);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Map drill-down failed");
    } finally {
      setActing(false);
    }
  }

  async function backToNational() {
    const token = getPoliticianToken();
    if (!token) return;
    setActing(true);
    try {
      const map = await fetchMapAnalytics(token, "national");
      setMapData(map);
      setSelectedProvince(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load map");
    } finally {
      setActing(false);
    }
  }

  async function upgrade() {
    const token = getPoliticianToken();
    if (!token) return;
    setActing(true);
    setError(null);
    try {
      const { checkoutUrl } = await createPremiumCheckout(token);
      window.location.href = checkoutUrl;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
    } finally {
      setActing(false);
    }
  }

  async function download(format: "csv" | "pdf") {
    const token = getPoliticianToken();
    if (!token) return;
    setActing(true);
    try {
      const blob = await exportPremiumAnalytics(token, format);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = format === "pdf" ? "agora-premium-analytics.pdf" : "agora-premium-analytics.csv";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Export failed");
    } finally {
      setActing(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading Premium analytics…" />;
  if (error && !summary) return <ErrorState message={error} />;

  const locked = summary?.locked ?? true;
  const mapRows = selectedProvince
    ? (mapData?.municipalities ?? [])
    : (mapData?.regions ?? []);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Premium analytics</h1>
          <p className="text-sm text-muted-foreground">
            Aggregated vote distribution for your public figure profile (k-anonymity protected).
          </p>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link href={routes.politician.dashboard}>← Dashboard</Link>
        </Button>
      </div>

      {error ? <ErrorState message={error} /> : null}

      <Card>
        <CardHeader>
          <CardTitle>Subscription</CardTitle>
          <CardDescription>
            Status: {summary?.premiumStatus ?? "none"}
            {summary?.premiumExpiresAt ? ` · expires ${summary.premiumExpiresAt}` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {locked ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Upgrade to Premium to unlock demographics, territory breakdowns, trends, map
                drill-down, and CSV/PDF export. Individual voters are never exposed.
              </p>
              <Button disabled={acting} onClick={() => void upgrade()}>
                Upgrade to Premium
              </Button>
            </div>
          ) : (
            <p className="text-sm text-green-700">
              Premium active — analytics synced from server.
            </p>
          )}
        </CardContent>
      </Card>

      {!locked && demographics ? (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Age breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {visibleBuckets(demographics.age ?? []).length === 0 ? (
                  <p className="text-muted-foreground">No visible buckets yet.</p>
                ) : (
                  visibleBuckets(demographics.age).map((row) => (
                    <div key={row.ageGroup} className="flex justify-between border-b py-1">
                      <span>{row.ageGroup}</span>
                      <span className="text-muted-foreground">
                        {row.yes ?? 0} yes / {row.no ?? 0} no
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Gender breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {visibleBuckets(demographics.gender ?? []).length === 0 ? (
                  <p className="text-muted-foreground">No visible buckets yet.</p>
                ) : (
                  visibleBuckets(demographics.gender).map((row) => (
                    <div key={row.gender} className="flex justify-between border-b py-1">
                      <span>{row.gender}</span>
                      <span className="text-muted-foreground">
                        {row.yes ?? 0} yes / {row.no ?? 0} no
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Vote trends</CardTitle>
              <CardDescription>Weekly and monthly aggregated vote counts.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex gap-2">
                {(["weekly", "monthly"] as const).map((p) => (
                  <Button
                    key={p}
                    size="sm"
                    variant={trendPeriod === p ? "default" : "outline"}
                    onClick={() => setTrendPeriod(p)}
                  >
                    {p}
                  </Button>
                ))}
              </div>
              <div className="space-y-2 text-sm">
                {visibleBuckets(trends?.points ?? []).length === 0 ? (
                  <p className="text-muted-foreground">No trend data or buckets suppressed.</p>
                ) : (
                  visibleBuckets(trends?.points ?? []).map((row) => (
                    <div
                      key={String(row.period ?? row.periodStart)}
                      className="flex justify-between border-b py-1"
                    >
                      <span>{row.period ?? row.periodStart}</span>
                      <span className="text-muted-foreground">{row.voteCount ?? 0} votes</span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Geographic drill-down</CardTitle>
              <CardDescription>
                {selectedProvince
                  ? `Municipalities in ${selectedProvince.name}`
                  : "National provinces — select a region"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {selectedProvince ? (
                <Button variant="ghost" size="sm" disabled={acting} onClick={() => void backToNational()}>
                  ← Back to provinces
                </Button>
              ) : null}
              {mapRows.length === 0 ? (
                <p className="text-muted-foreground">No regional data or buckets suppressed.</p>
              ) : (
                mapRows.map((row) => {
                  const key = String(row.provinceId ?? row.cityId ?? row.provinceName ?? row.cityName);
                  if (row.hidden) {
                    return (
                      <div key={key} className="flex justify-between border-b py-1 text-muted-foreground">
                        <span>Suppressed (privacy)</span>
                        <span>—</span>
                      </div>
                    );
                  }
                  const label = row.provinceName ?? row.cityName ?? "Region";
                  return (
                    <div key={key} className="flex justify-between border-b py-1">
                      {!selectedProvince && row.provinceId != null ? (
                        <button
                          type="button"
                          className="text-left text-primary underline-offset-2 hover:underline"
                          disabled={acting}
                          onClick={() => void drillProvince(row.provinceId!, label)}
                        >
                          {label}
                        </button>
                      ) : (
                        <span>{label}</span>
                      )}
                      <span className="text-muted-foreground">{row.voteCount ?? 0} votes</span>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={acting} onClick={() => void download("csv")}>
              Export CSV
            </Button>
            <Button variant="outline" disabled={acting} onClick={() => void download("pdf")}>
              Export PDF
            </Button>
          </div>
        </>
      ) : locked ? (
        <Card>
          <CardHeader>
            <CardTitle>Locked analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Demographics, trends, map drill-down, and export require an active Premium
              subscription on your verified politician account.
            </p>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
