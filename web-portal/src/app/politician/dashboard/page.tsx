"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApprovalIndexChart } from "@/components/politician/approval-index-chart";
import { VerifiedBadge } from "@/components/common/verified-badge";
import { getPoliticianSessionJson } from "@/lib/auth/session";
import type { PoliticianSession } from "@/types/politician";

export default function PoliticianDashboardPage() {
  const [session, setSession] = useState<PoliticianSession | null>(null);

  useEffect(() => {
    const raw = getPoliticianSessionJson();
    if (raw) setSession(JSON.parse(raw) as PoliticianSession);
  }, []);

  const verified = session?.status === "verified";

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
          <ApprovalIndexChart />
        </CardContent>
      </Card>

      {/* TODO: GET /politician/analytics/demographics when Premium politician plan ships */}
      <Card>
        <CardHeader>
          <CardTitle>Demographics (Premium)</CardTitle>
          <CardDescription>
            Age, gender, and territory breakdowns — backend endpoints pending.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Reuse admin filter logic from{" "}
            <code className="rounded bg-muted px-1">
              /admin/getPublicFigureDetailFiltered
            </code>{" "}
            with politician-scoped auth.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
