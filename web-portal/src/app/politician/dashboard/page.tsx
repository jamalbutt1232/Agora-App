"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VerifiedBadge } from "@/components/common/verified-badge";
import { LoadingBlock } from "@/components/common/state-messages";
import { fetchPremiumSummary } from "@/lib/api/premium";
import { fetchPoliticianDashboard } from "@/lib/api/politician";
import { ApprovalIndexChart, type TrendPoint } from "@/components/politician/approval-index-chart";
import { dashboardTrendToApprovalPoints } from "@/lib/utils/approvalTrend";
import { getPoliticianSessionJson, getPoliticianToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";
import type { PoliticianSession } from "@/types/politician";

const REFRESH_MS = 60_000;

function currentApprovalPercent(likes: number, dislikes: number): number | null {
  const total = likes + dislikes;
  if (total === 0) return null;
  return Math.round((likes / total) * 1000) / 10;
}

export default function PoliticianDashboardPage() {
  const [session, setSession] = useState<PoliticianSession | null>(null);
  const [premiumLocked, setPremiumLocked] = useState(true);
  const [trendPoints, setTrendPoints] = useState<TrendPoint[]>([]);
  const [approvalNow, setApprovalNow] = useState<number | null>(null);
  const [trendsLoading, setTrendsLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadApprovalData = useCallback(async (token: string) => {
    setTrendsLoading(true);
    try {
      const dashboard = await fetchPoliticianDashboard(token);
      const figure = dashboard.publicFigure;
      if (!figure) {
        setTrendPoints([]);
        setApprovalNow(null);
        return;
      }
      const likes = figure.likes ?? 0;
      const dislikes = figure.dislikes ?? 0;
      setApprovalNow(currentApprovalPercent(likes, dislikes));
      setTrendPoints(dashboardTrendToApprovalPoints(figure.trend ?? []));
    } catch {
      setTrendPoints([]);
      setApprovalNow(null);
    } finally {
      setTrendsLoading(false);
    }
  }, []);

  useEffect(() => {
    const raw = getPoliticianSessionJson();
    if (raw) setSession(JSON.parse(raw) as PoliticianSession);

    const token = getPoliticianToken();
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function bootstrap() {
      try {
        const summary = await fetchPremiumSummary(token!);
        if (!cancelled) setPremiumLocked(summary.locked);
      } catch {
        if (!cancelled) setPremiumLocked(true);
      }
      await loadApprovalData(token!);
      if (!cancelled) setLoading(false);
    }

    void bootstrap();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void loadApprovalData(token);
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void loadApprovalData(token);
      }
    }, REFRESH_MS);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [loadApprovalData]);

  const verified = session?.status === "verified";

  if (loading) return <LoadingBlock label="Loading dashboard…" />;

  return (
    <div className="space-y-6">
      {!verified ? (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardHeader>
            <CardTitle className="text-base">Dashboard locked</CardTitle>
            <CardDescription>
              Full analytics appear after Agora verifies your profile. Check
              verification status for next steps.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="flex items-center gap-2">
          <VerifiedBadge size="md" />
          <span className="text-sm text-muted-foreground">
            Your public profile is verified and visible to citizens.
          </span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Approval index</CardTitle>
          <CardDescription>
            Real-time like/dislike ratio for your public figure profile.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ApprovalIndexChart
            points={trendPoints}
            loading={trendsLoading}
            currentApprovalPercent={approvalNow}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Demographics (Premium)</CardTitle>
          <CardDescription>
            Age, gender, territory breakdowns, trends, and map drill-down.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {premiumLocked ? (
            <>
              <p className="text-sm text-muted-foreground">
                Premium subscription required. Data is aggregated and protected
                with k-anonymity — individual voters are never exposed.
              </p>
              <Button asChild>
                <Link href={routes.politician.premium}>Upgrade to Premium</Link>
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-green-700">Premium active.</p>
              <Button variant="outline" asChild>
                <Link href={routes.politician.premium}>Open Premium analytics</Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
