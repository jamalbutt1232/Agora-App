"use client";

import { useEffect, useMemo, useState } from "react";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ApplicationsTable } from "@/components/admin/applications-table";
import { LoadingBlock, ErrorState } from "@/components/common/state-messages";
import { fetchPoliticianApplications } from "@/lib/api/politician";
import { safeFilter, toArray } from "@/lib/api/normalize";
import { getAdminToken } from "@/lib/auth/session";
import type {
  PoliticianApplication,
  PoliticianPaymentStatus,
  PoliticianVerificationStatus,
} from "@/types/politician";
import { paymentStatusLabels } from "@/lib/constants/payment-status";
import { verificationStatusLabels } from "@/lib/constants/verification-status";

export default function PoliticianApplicationsPage() {
  const [rows, setRows] = useState<PoliticianApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    PoliticianVerificationStatus | "all"
  >("all");
  const [paymentFilter, setPaymentFilter] = useState<
    PoliticianPaymentStatus | "all"
  >("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const token = getAdminToken();
    if (!token) return;
    fetchPoliticianApplications(token)
      .then((data) => setRows(toArray<PoliticianApplication>(data)))
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Failed to load applications"),
      )
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () =>
      safeFilter<PoliticianApplication>(rows, (r) => {
        if (statusFilter !== "all" && r.status !== statusFilter) return false;
        if (paymentFilter !== "all" && r.paymentStatus !== paymentFilter) {
          return false;
        }
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          (r.fullName ?? "").toLowerCase().includes(q) ||
          (r.email ?? "").toLowerCase().includes(q) ||
          (r.role ?? "").toLowerCase().includes(q)
        );
      }),
    [rows, statusFilter, paymentFilter, search],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select
            id="status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
                e.target.value as PoliticianVerificationStatus | "all",
              )
            }
          >
            <option value="all">All statuses</option>
            {(Object.keys(verificationStatusLabels) as PoliticianVerificationStatus[]).map(
              (s) => (
                <option key={s} value={s}>
                  {verificationStatusLabels[s]}
                </option>
              ),
            )}
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="payment">Payment</Label>
          <Select
            id="payment"
            value={paymentFilter}
            onChange={(e) =>
              setPaymentFilter(e.target.value as PoliticianPaymentStatus | "all")
            }
          >
            <option value="all">All payments</option>
            {(Object.keys(paymentStatusLabels) as PoliticianPaymentStatus[]).map(
              (s) => (
                <option key={s} value={s}>
                  {paymentStatusLabels[s]}
                </option>
              ),
            )}
          </Select>
        </div>
        <div className="flex-1 space-y-2">
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            placeholder="Name, email, or role…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? <LoadingBlock rows={5} /> : null}
      {error ? <ErrorState message={error} /> : null}
      {!loading && !error ? <ApplicationsTable rows={filtered} /> : null}
    </div>
  );
}
