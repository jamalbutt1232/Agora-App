"use client";

import { Badge } from "@/components/ui/badge";
import {
  verificationStatusLabels,
  verificationStatusVariants,
} from "@/lib/constants/verification-status";
import type { PoliticianVerificationStatus } from "@/types/politician";

export function VerificationStatusCard({
  status,
}: {
  status: PoliticianVerificationStatus;
}) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">Current status</p>
      <Badge
        variant={verificationStatusVariants[status]}
        className="mt-2"
      >
        {verificationStatusLabels[status]}
      </Badge>
    </div>
  );
}
