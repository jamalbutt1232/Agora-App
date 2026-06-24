"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LoadingBlock, ErrorState } from "@/components/common/state-messages";
import { completePremiumCheckout } from "@/lib/api/premium";
import { getPoliticianToken } from "@/lib/auth/session";
import { routes } from "@/config/routes";

/** Stripe success redirect — syncs Premium from backend (never marks active client-side). */
export default function PoliticianPremiumSuccessPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id")?.trim() ?? "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const token = getPoliticianToken();
    if (!token) {
      setStatus("error");
      setMessage("Sign in to confirm Premium subscription.");
      return;
    }
    if (!sessionId) {
      setStatus("error");
      setMessage("Missing checkout session.");
      return;
    }

    completePremiumCheckout(token, sessionId)
      .then((summary) => {
        setStatus("ok");
        setMessage(
          summary.premiumActive
            ? "Premium is active. Analytics are unlocked."
            : "Checkout recorded — refresh status if analytics stay locked.",
        );
      })
      .catch((e) => {
        setStatus("error");
        setMessage(e instanceof Error ? e.message : "Confirmation failed");
      });
  }, [sessionId]);

  if (status === "loading") {
    return <LoadingBlock label="Confirming Premium subscription…" />;
  }

  return (
    <div className="mx-auto max-w-lg space-y-6 pt-8">
      <Card>
        <CardHeader>
          <CardTitle>{status === "ok" ? "Premium confirmed" : "Confirmation issue"}</CardTitle>
          <CardDescription>
            Subscription status is always loaded from the server after Stripe checkout.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {message ? (
            status === "error" ? (
              <ErrorState message={message} />
            ) : (
              <p className="text-sm text-green-700">{message}</p>
            )
          ) : null}
          <Button asChild>
            <Link href={routes.politician.premium}>Open Premium analytics</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
