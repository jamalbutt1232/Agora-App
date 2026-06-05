"use client";

import { useState } from "react";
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
import { createPoliticianPaymentSession } from "@/lib/api/politician";
import { getPoliticianToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";

export default function PoliticianPaymentPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startPayment() {
    const token = getPoliticianToken();
    if (!token) return;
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
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Payment unavailable</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <Button onClick={startPayment} disabled={loading} className="w-full">
            {loading ? "Redirecting…" : "Pay with Stripe"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Payment is not processed yet — Stripe Checkout will be added in a later milestone.
            Ask an admin to mark your application paid for testing, or use the admin mark-paid action.
          </p>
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
