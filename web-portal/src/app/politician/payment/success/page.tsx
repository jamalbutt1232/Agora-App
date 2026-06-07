"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { completePoliticianPayment } from "@/lib/api/politician";
import { getPoliticianToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";

function PoliticianPaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getPoliticianToken();
    if (!token) {
      setError("Please log in again to confirm your payment.");
      setLoading(false);
      return;
    }
    if (!sessionId) {
      setError("Missing payment session. Return to the payment page and try again.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const result = await completePoliticianPayment(token, sessionId);
        if (cancelled) return;
        if (result.ok) {
          setMessage(
            "Payment received. Your application is now pending verification by the Agorà team.",
          );
        } else {
          setError(result.error ?? "Could not confirm payment.");
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not confirm payment.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  return (
    <div className="mx-auto max-w-lg space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Payment confirmation</CardTitle>
          <CardDescription>
            We are verifying your Stripe payment with our server.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <p className="text-sm text-muted-foreground">Confirming payment…</p>
          ) : null}
          {message ? (
            <Alert>
              <AlertTitle>Success</AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          ) : null}
          {error ? (
            <Alert variant="destructive">
              <AlertTitle>Could not confirm payment</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          <Button variant="outline" asChild className="w-full">
            <Link href={routes.politician.verificationStatus}>
              View verification status
            </Link>
          </Button>
          {!message && !loading ? (
            <Button asChild className="w-full">
              <Link href={routes.politician.payment}>Back to payment</Link>
            </Button>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

export default function PoliticianPaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <p className="text-center text-sm text-muted-foreground">
          Loading payment confirmation…
        </p>
      }
    >
      <PoliticianPaymentSuccessContent />
    </Suspense>
  );
}
