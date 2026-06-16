"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { LoadingBlock, ErrorState, SuccessState } from "@/components/common/state-messages";
import { fetchPollRequestDetail, submitPollDecision } from "@/lib/api/polls";
import { getAdminToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";
import {
  consultationStatusLabels,
  consultationStatusVariants,
} from "@/lib/constants/consultation-status";
import type {
  ConsultationStatusHistoryEntry,
  PollRequestDetail,
} from "@/types/consultation";
import { toArray } from "@/lib/api/normalize";

export default function PollRequestDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  const [item, setItem] = useState<PollRequestDetail | null>(null);
  const [notes, setNotes] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    const token = getAdminToken();
    if (!token || !Number.isFinite(id)) return;
    fetchPollRequestDetail(token, id)
      .then((detail) => {
        setItem(detail);
        setNotes(detail.internalNotes ?? "");
        setRejectionReason(detail.rejectionReason ?? "");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, [id]);

  async function decide(action: "approve" | "reject" | "request_changes") {
    const token = getAdminToken();
    if (!token) return;
    setActing(true);
    setError(null);
    setSuccess(null);
    try {
      await submitPollDecision(token, id, action, {
        internalNotes: notes,
        rejectionReason: action === "reject" ? rejectionReason : rejectionReason,
      });
      setSuccess(`Poll ${action.replace("_", " ")} recorded.`);
      const detail = await fetchPollRequestDetail(token, id);
      setItem(detail);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setActing(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading poll…" />;
  if (error && !item) return <ErrorState message={error} />;
  if (!item) return <ErrorState message="Poll not found." />;

  const canDecide = item.status === "pending_review" || item.status === "changes_requested";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href={routes.admin.polls} className="text-sm text-primary hover:underline">
        ← Back to poll requests
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{item.title || `Poll #${item.id}`}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Submitted {item.submittedAt || "—"}
          </p>
        </div>
        <Badge variant={consultationStatusVariants[item.status]}>
          {consultationStatusLabels[item.status]}
        </Badge>
      </div>

      {success ? <SuccessState message={success} /> : null}
      {error ? <ErrorState message={error} /> : null}

      <Card>
        <CardHeader>
          <CardTitle>Poll details</CardTitle>
          <CardDescription>Poll request for editorial review.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {item.politician ? (
            <div className="rounded-md border bg-muted/30 px-3 py-3">
              <p className="font-medium">Submitted by</p>
              <p>{item.politician.fullName}</p>
              <p className="text-muted-foreground">{item.politician.email}</p>
              <p className="text-muted-foreground">
                {item.politician.role}
                {item.politician.organization ? ` · ${item.politician.organization}` : ""}
              </p>
              <p className="text-muted-foreground">
                {item.politician.territoryLabel} ({item.politician.territoryType})
              </p>
            </div>
          ) : null}
          {item.subtitle ? (
            <p>
              <span className="font-medium">Subtitle:</span> {item.subtitle}
            </p>
          ) : null}
          <p>
            <span className="font-medium">Details:</span> {item.details || "—"}
          </p>
          <p>
            <span className="font-medium">End date:</span> {item.endDate || "—"}
          </p>
          <p>
            <span className="font-medium">Response type:</span> {item.responseType || "—"}
          </p>
          {item.rejectionReason ? (
            <p className="text-destructive">
              <span className="font-medium">Feedback:</span> {item.rejectionReason}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {toArray<ConsultationStatusHistoryEntry>(item.history).length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Status history</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {toArray<ConsultationStatusHistoryEntry>(item.history).map((h, i) => (
              <div key={i} className="rounded-md border px-3 py-2">
                <p className="font-medium">{h.status}</p>
                <p className="text-muted-foreground">{h.changedAt}</p>
                {h.note ? <p className="mt-1">{h.note}</p> : null}
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {canDecide ? (
        <Card>
          <CardHeader>
            <CardTitle>Editorial decision</CardTitle>
            <CardDescription>
              Approve to publish the poll. Reject or return for modifications.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="notes">Internal notes</Label>
              <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="rejection">Rejection / return reason (shown to submitter)</Label>
              <Textarea
                id="rejection"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={2}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button disabled={acting} onClick={() => void decide("approve")}>
                Approve & publish
              </Button>
              <Button
                variant="outline"
                disabled={acting}
                onClick={() => void decide("request_changes")}
              >
                Return for changes
              </Button>
              <Button variant="destructive" disabled={acting} onClick={() => void decide("reject")}>
                Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Decision recorded</CardTitle>
            <CardDescription>
              This poll is {consultationStatusLabels[item.status].toLowerCase()}. No further approve
              or reject actions are available.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
