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
import {
  fetchPoliticianApplicationDetail,
  markApplicationPaid,
  submitApplicationDecision,
} from "@/lib/api/politician";
import { getAdminToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";
import {
  paymentStatusLabels,
  paymentStatusVariants,
  normalizePaymentStatus,
} from "@/lib/constants/payment-status";
import {
  verificationStatusLabels,
  verificationStatusVariants,
  isTerminalVerificationStatus,
  canApproveApplication,
  canRejectOrRequestChanges,
} from "@/lib/constants/verification-status";
import type { PoliticianApplicationDetail } from "@/types/admin";
import { siteConfig } from "@/config/site";

export default function ApplicationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = Number(params.id);
  const [app, setApp] = useState<PoliticianApplicationDetail | null>(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    const token = getAdminToken();
    if (!token || !Number.isFinite(id)) return;
    fetchPoliticianApplicationDetail(token, id)
      .then((detail) => {
        setApp(detail);
        setNotes(detail.internalNotes ?? "");
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Failed to load"),
      )
      .finally(() => setLoading(false));
  }, [id]);

  async function decide(
    action: "approve" | "reject" | "request_changes",
  ) {
    const token = getAdminToken();
    if (!token) return;
    setActing(true);
    setError(null);
    setSuccess(null);
    try {
      await submitApplicationDecision(token, id, action, notes);
      setSuccess(`Application ${action.replace("_", " ")} recorded.`);
      router.refresh();
      const detail = await fetchPoliticianApplicationDetail(token, id);
      setApp(detail);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setActing(false);
    }
  }

  if (loading) return <LoadingBlock rows={4} />;
  if (error && !app) return <ErrorState message={error} />;
  if (!app) return <ErrorState message="Application not found" />;

  const payment = normalizePaymentStatus(app.paymentStatus);
  const terminal = isTerminalVerificationStatus(app.status);
  const showApprove = canApproveApplication(app.status);
  const showRejectOrChanges = canRejectOrRequestChanges(app.status);
  const showMarkPaid =
    (payment === "unpaid" || payment === "failed") &&
    (app.status === "payment_pending" || app.status === "changes_requested");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button variant="ghost" size="sm" asChild>
        <Link href={routes.admin.applications}>← Back to list</Link>
      </Button>

      {success ? <SuccessState message={success} /> : null}
      {error ? <ErrorState message={error} /> : null}

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>{app.fullName}</CardTitle>
            <Badge variant={verificationStatusVariants[app.status]}>
              {verificationStatusLabels[app.status]}
            </Badge>
          </div>
          <CardDescription>{app.email}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <span className="text-muted-foreground">Role</span>
            <p className="font-medium">{app.role}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Organization</span>
            <p className="font-medium">{app.organization}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Territory</span>
            <p className="font-medium">
              {app.territoryType}: {app.territoryLabel}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Submitted</span>
            <p className="font-medium">
              {new Date(app.submittedAt).toLocaleString()}
            </p>
          </div>
          {app.officialSourceUrl ? (
            <div className="sm:col-span-2">
              <span className="text-muted-foreground">Official source</span>
              <p>
                <a
                  href={app.officialSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {app.officialSourceUrl}
                </a>
              </p>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Participation fee</CardTitle>
          <CardDescription>
            Stripe one-time registration payment before verification.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <span className="text-muted-foreground">Payment status</span>
            <p className="mt-1">
              <Badge variant={paymentStatusVariants[payment]}>
                {paymentStatusLabels[payment]}
              </Badge>
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Stripe reference</span>
            <p className="mt-1 font-mono text-xs break-all">
              {app.paymentReference ?? "—"}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">SLA</CardTitle>
          <CardDescription>
            Target decision within {siteConfig.slaWorkingDays} working days of
            submission.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm">
          {app.slaDueAt ? (
            <p>
              Due by:{" "}
              <strong>{new Date(app.slaDueAt).toLocaleDateString()}</strong>
              {app.slaOverdue ? (
                <Badge variant="destructive" className="ml-2">
                  Overdue
                </Badge>
              ) : (
                <Badge variant="success" className="ml-2">
                  On track
                </Badge>
              )}
            </p>
          ) : null}
          {app.decisionAt ? (
            <p className="mt-2 text-muted-foreground">
              Decision: {new Date(app.decisionAt).toLocaleString()}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Internal notes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (not shown to applicant)</Label>
            <Textarea
              id="notes"
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              readOnly={terminal}
              disabled={terminal}
            />
          </div>
          {terminal ? (
            <p className="text-sm text-muted-foreground">
              {app.status === "verified"
                ? "This application has been approved. No further admin actions are available."
                : "This application was rejected. No further admin actions are available."}
            </p>
          ) : (
          <div className="flex flex-wrap gap-2">
            {showApprove ? (
            <Button
              disabled={acting}
              onClick={() => decide("approve")}
            >
              Approve
            </Button>
            ) : null}
            {showRejectOrChanges ? (
            <>
            <Button
              variant="destructive"
              disabled={acting}
              onClick={() => decide("reject")}
            >
              Reject
            </Button>
            <Button
              variant="outline"
              disabled={acting}
              onClick={() => decide("request_changes")}
            >
              Request changes
            </Button>
            </>
            ) : null}
            {showMarkPaid ? (
              <Button
                variant="secondary"
                disabled={acting}
                onClick={async () => {
                  const token = getAdminToken();
                  if (!token) return;
                  setActing(true);
                  setError(null);
                  try {
                    const detail = await markApplicationPaid(token, id);
                    setApp(detail);
                    setSuccess("Payment marked paid (dev/testing).");
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Mark paid failed");
                  } finally {
                    setActing(false);
                  }
                }}
              >
                Mark paid (test)
              </Button>
            ) : null}
          </div>
          )}
          {!terminal ? (
          <p className="text-xs text-muted-foreground">
            Approve creates a verified public figure profile. Mark paid (test) is
            only available when ALLOW_ADMIN_MARK_PAID is enabled on the API.
          </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
