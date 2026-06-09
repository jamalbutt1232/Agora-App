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
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  createPoliticianPaymentSession,
  fetchPoliticianStatus,
} from "@/lib/api/politician";
import {
  canRetryPoliticianPayment,
  normalizePaymentStatus,
  paymentStatusMessages,
} from "@/lib/constants/payment-status";
import { getPoliticianToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";
import type { PoliticianPaymentStatus } from "@/types/politician";

export default function PoliticianPaymentPage() {
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] =
    useState<PoliticianPaymentStatus>("unpaid");
  const [accountStatus, setAccountStatus] = useState<string>("payment_pending");

  useEffect(() => {
    const token = getPoliticianToken();
    if (!token) {
      setStatusLoading(false);
      return;
    }
    fetchPoliticianStatus(token)
      .then((detail) => {
        setPaymentStatus(normalizePaymentStatus(detail.paymentStatus));
        setAccountStatus(detail.status);
      })
      .catch(() => {
        /* keep defaults */
      })
      .finally(() => setStatusLoading(false));
  }, []);

  const canRetry = canRetryPoliticianPayment(paymentStatus);
  const statusMessage =
    paymentStatus === "paid" && accountStatus === "pending_verification"
      ? "Payment received. Verification pending."
      : paymentStatusMessages[paymentStatus];

  async function startPayment() {
    const token = getPoliticianToken();
    if (!token) return;
    if (!canRetry) {
      setError("Payment has already been completed.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await createPoliticianPaymentSession(token);
      const checkoutUrl = result.checkoutUrl;
      if (!checkoutUrl || checkoutUrl.startsWith("#")) {
        setError(
          result.error ??
            "Stripe checkout not configured — payment will be enabled in a later milestone.",
        );
      } else {
        window.location.href = checkoutUrl;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Participation fee</CardTitle>
          <CardDescription>
            One-time registration fee before profile verification (Milestone 4
            §3.1.7).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!statusLoading ? (
            <Alert variant={paymentStatus === "failed" ? "destructive" : "default"}>
              <AlertTitle>Payment status</AlertTitle>
              <AlertDescription>{statusMessage}</AlertDescription>
            </Alert>
          ) : null}
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Payment unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          {canRetry ? (
            <Button onClick={startPayment} disabled={loading} className="w-full">
              {loading
                ? "Redirecting…"
                : paymentStatus === "failed"
                  ? "Retry payment"
                  : "Pay with Stripe"}
            </Button>
          ) : (
            <Button asChild className="w-full" variant="outline">
              <Link href={routes.politician.verificationStatus}>
                View verification status
              </Link>
            </Button>
          )}
          {canRetry ? (
            <p className="text-xs text-muted-foreground">
              You will be redirected to Stripe&apos;s secure checkout page. After
              payment, return here via the success link to continue verification.
            </p>
          ) : null}
        </CardContent>
      </Card>
      <Button variant="outline" asChild>
        <Link href={routes.politician.verificationStatus}>
          View verification status
        </Link>
      </Button>
    </div>
  );
}
