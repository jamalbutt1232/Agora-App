"use client";

import { useEffect, useState } from "react";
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
import { fetchPremiumSummary, fetchTrendsAnalytics } from "@/lib/api/premium";
import { ApprovalIndexChart, type TrendPoint } from "@/components/politician/approval-index-chart";
import { getPoliticianSessionJson, getPoliticianToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";
import type { PoliticianSession } from "@/types/politician";

export default function PoliticianDashboardPage() {
  const [session, setSession] = useState<PoliticianSession | null>(null);
  const [premiumLocked, setPremiumLocked] = useState(true);
  const [trendPoints, setTrendPoints] = useState<TrendPoint[]>([]);
  const [trendsLoading, setTrendsLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const raw = getPoliticianSessionJson();
    if (raw) setSession(JSON.parse(raw) as PoliticianSession);

    const token = getPoliticianToken();
    if (!token) {
      setLoading(false);
      return;
    }
    fetchPremiumSummary(token)
      .then(async (s) => {
        setPremiumLocked(s.locked);
        if (!s.locked) {
          setTrendsLoading(true);
          try {
            const trends = await fetchTrendsAnalytics(token, "weekly");
            setTrendPoints(
              (trends.points ?? [])
                .filter((p) => !p.hidden)
                .map((p) => ({
                  label: String(p.period ?? p.periodStart ?? "—"),
                  votes: p.voteCount ?? 0,
                })),
            );
          } catch {
            setTrendPoints([]);
          } finally {
            setTrendsLoading(false);
          }
        }
      })
      .catch(() => setPremiumLocked(true))
      .finally(() => setLoading(false));
  }, []);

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
          <ApprovalIndexChart points={trendPoints} loading={trendsLoading} />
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
