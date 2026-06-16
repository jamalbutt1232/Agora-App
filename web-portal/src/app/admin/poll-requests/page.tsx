"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { LoadingBlock, ErrorState } from "@/components/common/state-messages";
import { fetchPollRequests } from "@/lib/api/polls";
import { safeFilter, toArray } from "@/lib/api/normalize";
import { getAdminToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";
import {
  consultationStatusLabels,
  consultationStatusVariants,
} from "@/lib/constants/consultation-status";
import type { ConsultationEditorialStatus, PollRequest } from "@/types/consultation";

export default function PollRequestsPage() {
  const [rows, setRows] = useState<PollRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<ConsultationEditorialStatus | "all">(
    "pending_review",
  );
  const [search, setSearch] = useState("");

  useEffect(() => {
    const token = getAdminToken();
    if (!token) return;
    fetchPollRequests(token, { status: statusFilter, search })
      .then((data) => setRows(toArray<PollRequest>(data)))
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load polls"))
      .finally(() => setLoading(false));
  }, [statusFilter, search]);

  const filtered = useMemo(() => {
    if (!search.trim()) return toArray<PollRequest>(rows);
    const q = search.toLowerCase();
    return safeFilter<PollRequest>(
      rows,
      (r) =>
        (r.title ?? "").toLowerCase().includes(q) ||
        (r.details ?? "").toLowerCase().includes(q) ||
        (r.politician?.fullName ?? "").toLowerCase().includes(q),
    );
  }, [rows, search]);

  if (loading) return <LoadingBlock label="Loading poll requests…" />;
  if (error) return <ErrorState message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Poll requests</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review, approve, reject, or return poll submissions before they go live.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Select
            id="status"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as ConsultationEditorialStatus | "all")
            }
          >
            <option value="all">All statuses</option>
            {(Object.keys(consultationStatusLabels) as ConsultationEditorialStatus[]).map(
              (s) => (
                <option key={s} value={s}>
                  {consultationStatusLabels[s]}
                </option>
              ),
            )}
          </Select>
        </div>
        <div className="min-w-[220px] flex-1 space-y-2">
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Title, details, or politician…"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Politician</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">End date</th>
              <th className="px-4 py-3 font-medium">Type</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No poll requests match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((row) => (
                <tr key={row.id} className="border-t hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <Link
                      href={routes.admin.pollDetail(row.id)}
                      className="font-medium text-primary hover:underline"
                    >
                      {row.title || `Poll #${row.id}`}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {row.politician?.fullName ? (
                      <div>
                        <p className="font-medium text-foreground">{row.politician.fullName}</p>
                        <p className="text-xs">{row.politician.email}</p>
                      </div>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={consultationStatusVariants[row.status]}>
                      {consultationStatusLabels[row.status]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{row.endDate || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.responseType ?? "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
