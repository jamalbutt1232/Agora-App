"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { VerificationStatusCard } from "@/components/politician/verification-status-card";
import { LoadingBlock, ErrorState } from "@/components/common/state-messages";
import {
  normalizePaymentStatus,
  paymentStatusMessages,
} from "@/lib/constants/payment-status";
import { verificationStatusLabels } from "@/lib/constants/verification-status";
import { fetchPoliticianStatus } from "@/lib/api/politician";
import { getPoliticianToken, setPoliticianSession } from "@/lib/auth/session";
import { routes } from "@/config/routes";
import type {
  PoliticianPaymentStatus,
  PoliticianSession,
  PoliticianVerificationStatus,
} from "@/types/politician";

const flowSteps: PoliticianVerificationStatus[] = [
  "payment_pending",
  "payment_received",
  "pending_verification",
  "verified",
];

function StatusGuide({
  current,
  paymentStatus,
}: {
  current: PoliticianVerificationStatus;
  paymentStatus: PoliticianPaymentStatus;
}) {
  const guides: Record<PoliticianVerificationStatus, { title: string; body: string; cta?: string; href?: string }> = {
    draft: {
      title: "Complete registration",
      body: "Finish signup and proceed to payment.",
      cta: "Pay participation fee",
      href: routes.politician.payment,
    },
    payment_pending: {
      title: "Payment pending",
      body: "Pay the participation fee to continue verification.",
      cta: "Go to payment",
      href: routes.politician.payment,
    },
    payment_received: {
      title: "Payment received",
      body: "Agora will review your application within 5 working days.",
    },
    pending_verification: {
      title: "Pending verification",
      body: "Our team is checking official sources. You will be notified when a decision is made.",
    },
    verified: {
      title: "Verified",
      body: "Your profile is active. Open your dashboard for approval analytics.",
      cta: "Open dashboard",
      href: routes.politician.dashboard,
    },
    rejected: {
      title: "Application rejected",
      body: "Contact Agora support or submit a new application if eligible.",
    },
    changes_requested: {
      title: "Changes requested",
      body: "Update your registration details and resubmit when prompted.",
      cta: "Update registration",
      href: routes.auth.politicianSignup,
    },
  };
  const g = guides[current];
  const paymentNote =
    paymentStatus === "paid" && current === "pending_verification"
      ? "Payment received. Verification pending."
      : paymentStatusMessages[paymentStatus];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{g.title}</CardTitle>
        <CardDescription>
          {g.body}
          {paymentStatus !== "paid" || current === "payment_pending" ? (
            <>
              <br />
              <span className="mt-2 block font-medium text-foreground">
                {paymentNote}
              </span>
            </>
          ) : null}
        </CardDescription>
      </CardHeader>
      {g.cta && g.href ? (
        <CardContent>
          <Button asChild>
            <Link href={g.href}>{g.cta}</Link>
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}

export default function VerificationStatusPage() {
  const [session, setSession] = useState<PoliticianSession | null>(null);
  const [paymentStatus, setPaymentStatus] =
    useState<PoliticianPaymentStatus>("unpaid");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getPoliticianToken();
    if (!token) {
      setLoading(false);
      return;
    }
    fetchPoliticianStatus(token)
      .then((detail) => {
        const next: PoliticianSession = {
          token,
          email: detail.email,
          fullName: detail.fullName,
          status: detail.status,
          figureId: detail.figureId ?? null,
        };
        setSession(next);
        setPaymentStatus(normalizePaymentStatus(detail.paymentStatus));
        setPoliticianSession(token, JSON.stringify(next));
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Failed to load status"),
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingBlock rows={3} />;
  if (error) return <ErrorState message={error} />;
  if (!session) return <ErrorState message="Please sign in as a politician." />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <VerificationStatusCard status={session.status} />
      <StatusGuide current={session.status} paymentStatus={paymentStatus} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Verification pipeline</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-2 text-sm">
            {flowSteps.map((step) => (
              <li
                key={step}
                className={
                  session.status === step
                    ? "font-medium text-primary"
                    : "text-muted-foreground"
                }
              >
                {verificationStatusLabels[step]}
                {session.status === step ? " ← you are here" : ""}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
