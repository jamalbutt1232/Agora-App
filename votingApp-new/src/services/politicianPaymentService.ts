import { useQuery } from "@tanstack/react-query";

import { apiRoutes } from "../constants/apiRoutes";
import { apiClient } from "./apiClient";

export type PoliticianPaymentStatus = {
  applicationSubmitted: boolean;
  applicationId: number | null;
  paymentRequired: boolean;
  paymentStatus: "unpaid" | "paid" | "failed";
  applicationStatus: string | null;
  canPay: boolean;
  amount: number;
  currency: string;
  paidAt?: string | null;
  message?: string | null;
};

import { buildPoliticianPaymentRedirectUrls } from "../utils/politicianPaymentCheckout";

export type PoliticianCheckoutSession = {
  checkoutUrl: string;
  sessionId: string;
};

function parseApiError(data: unknown, status: number): Error {
  if (typeof data === "object" && data && "error" in data) {
    return new Error(String((data as { error: string }).error));
  }
  return new Error(`Request failed (${status})`);
}

export async function fetchPoliticianPaymentStatus(
  applicationId?: number,
): Promise<PoliticianPaymentStatus> {
  const { data, status } = await apiClient.get<unknown>(
    apiRoutes.politician.paymentStatus,
    {
      params: applicationId != null ? { applicationId } : undefined,
      validateStatus: () => true,
    },
  );
  if (status !== 200) {
    throw parseApiError(data, status);
  }
  return data as PoliticianPaymentStatus;
}

export async function createPoliticianCheckoutSession(
  applicationId?: number,
): Promise<PoliticianCheckoutSession> {
  const redirects = buildPoliticianPaymentRedirectUrls();
  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.politician.createCheckoutSession,
    {
      ...(applicationId != null ? { applicationId } : {}),
      successUrl: redirects.successUrl,
      cancelUrl: redirects.cancelUrl,
    },
    { validateStatus: () => true },
  );
  if (status === 409) {
    const err = parseApiError(data, status);
    (err as Error & { alreadyPaid?: boolean }).alreadyPaid = true;
    throw err;
  }
  if (status < 200 || status >= 300) {
    throw parseApiError(data, status);
  }
  const body = data as PoliticianCheckoutSession;
  if (!body?.checkoutUrl) {
    throw new Error("Checkout URL missing from server response");
  }
  return body;
}

export type PoliticianPaymentCompleteResult = {
  ok: boolean;
  status: string;
  alreadyPaid?: boolean;
};

/** Confirm payment after Stripe redirect (server verifies session with Stripe). */
export async function completePoliticianCheckoutSession(
  sessionId: string,
  applicationId?: number,
): Promise<PoliticianPaymentCompleteResult> {
  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.politician.completeCheckoutSession,
    {
      sessionId,
      ...(applicationId != null ? { applicationId } : {}),
    },
    { validateStatus: () => true },
  );
  if (status < 200 || status >= 300) {
    throw parseApiError(data, status);
  }
  return data as PoliticianPaymentCompleteResult;
}

export function usePoliticianPaymentStatus(applicationId?: number, enabled = true) {
  return useQuery({
    queryKey: ["politicianPaymentStatus", applicationId ?? "latest"],
    queryFn: () => fetchPoliticianPaymentStatus(applicationId),
    enabled,
  });
}
