"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  paymentStatusLabels,
  paymentStatusVariants,
  normalizePaymentStatus,
} from "@/lib/constants/payment-status";
import {
  verificationStatusLabels,
  verificationStatusVariants,
} from "@/lib/constants/verification-status";
import { routes } from "@/config/routes";
import type { PoliticianApplication } from "@/types/politician";
import { toArray } from "@/lib/api/normalize";

export function ApplicationsTable({ rows }: { rows: PoliticianApplication[] }) {
  const safeRows = toArray<PoliticianApplication>(rows);
  if (safeRows.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No applications match your filters.</p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-muted/50">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Email</th>
            <th className="px-4 py-3 font-medium">Role</th>
            <th className="px-4 py-3 font-medium">Territory</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Payment</th>
            <th className="px-4 py-3 font-medium">Submitted</th>
            <th className="px-4 py-3 font-medium" />
          </tr>
        </thead>
        <tbody>
          {safeRows.map((row) => {
            const payment = normalizePaymentStatus(row.paymentStatus);
            return (
            <tr key={row.id} className="border-b last:border-0">
              <td className="px-4 py-3">{row.fullName}</td>
              <td className="px-4 py-3 text-muted-foreground">{row.email}</td>
              <td className="px-4 py-3">{row.role}</td>
              <td className="px-4 py-3">
                {row.territoryType}: {row.territoryLabel}
              </td>
              <td className="px-4 py-3">
                <Badge variant={verificationStatusVariants[row.status]}>
                  {verificationStatusLabels[row.status]}
                </Badge>
              </td>
              <td className="px-4 py-3">
                <Badge variant={paymentStatusVariants[payment]}>
                  {paymentStatusLabels[payment]}
                </Badge>
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {new Date(row.submittedAt).toLocaleDateString()}
              </td>
              <td className="px-4 py-3">
                <Link
                  href={routes.admin.applicationDetail(row.id)}
                  className="font-medium text-primary hover:underline"
                >
                  Review
                </Link>
              </td>
            </tr>
          );
          })}
        </tbody>
      </table>
    </div>
  );
}
