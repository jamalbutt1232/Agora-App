/**
 * Politician + admin verification API — Milestone 4 (real backend).
 */
import type {
  PoliticianApplication,
  PoliticianSession,
  PoliticianSignupPayload,
  PoliticianVerificationStatus,
} from "@/types/politician";
import type { PoliticianApplicationDetail } from "@/types/admin";
import { normalizePaymentStatus } from "@/lib/constants/payment-status";
import type { PoliticianPaymentStatus } from "@/types/politician";
import { ApiError, apiFormPost, apiGet, apiJson } from "./client";

function mapApplication<T extends { paymentStatus?: string | PoliticianPaymentStatus }>(
  row: T,
): T & { paymentStatus: PoliticianPaymentStatus } {
  return {
    ...row,
    paymentStatus: normalizePaymentStatus(row.paymentStatus),
  };
}

export async function politicianSignup(
  payload: PoliticianSignupPayload,
): Promise<{ message: string; applicationId: number }> {
  return apiJson("/politician/signup", { json: payload });
}

export async function politicianLogin(
  email: string,
  password: string,
): Promise<PoliticianSession> {
  return apiFormPost<PoliticianSession>("/politician/login", {
    body: { email, pass: password },
    loginRequest: true,
  });
}

export async function fetchPoliticianProfile(
  token: string,
): Promise<PoliticianSession> {
  return apiGet<PoliticianSession>("/politician/me", { token });
}

export async function fetchPoliticianStatus(
  token: string,
): Promise<PoliticianApplicationDetail> {
  const detail = await apiGet<PoliticianApplicationDetail>("/politician/status", {
    token,
  });
  return mapApplication(detail);
}

export async function createPoliticianPaymentSession(
  token: string,
): Promise<{
  checkoutUrl: string | null;
  sessionId?: string;
  error?: string;
}> {
  try {
    return await apiJson("/politician/payment/checkout", { token });
  } catch (e) {
    return {
      checkoutUrl: null,
      error: e instanceof Error ? e.message : "Payment unavailable",
    };
  }
}

export async function completePoliticianPayment(
  token: string,
  sessionId: string,
): Promise<{ ok: boolean; status?: string; error?: string }> {
  try {
    return await apiGet<{ ok: boolean; status?: string; error?: string }>(
      `/politician/payment/complete?session_id=${encodeURIComponent(sessionId)}`,
      { token },
    );
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Payment confirmation failed",
    };
  }
}

export async function fetchPoliticianApplications(
  adminToken: string,
  filters?: { status?: PoliticianVerificationStatus | "all"; search?: string },
): Promise<PoliticianApplication[]> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }
  const qs = params.toString();
  const rows = await apiGet<PoliticianApplication[]>(
    `/admin/politician-applications${qs ? `?${qs}` : ""}`,
    { token: adminToken },
  );
  return rows.map(mapApplication);
}

export async function fetchPoliticianApplicationDetail(
  adminToken: string,
  id: number,
): Promise<PoliticianApplicationDetail> {
  const detail = await apiGet<PoliticianApplicationDetail>(
    `/admin/politician-applications/${id}`,
    { token: adminToken },
  );
  return mapApplication(detail);
}

export async function submitApplicationDecision(
  adminToken: string,
  applicationId: number,
  action: "approve" | "reject" | "request_changes",
  internalNotes?: string,
): Promise<PoliticianApplicationDetail> {
  const path = `/admin/politician-applications/${applicationId}/${action === "request_changes" ? "request-changes" : action}`;
  return apiJson<PoliticianApplicationDetail>(path, {
    token: adminToken,
    json: { internalNotes: internalNotes ?? "" },
  });
}

/** Dev/testing only until Stripe webhook marks payment. */
export async function markApplicationPaid(
  adminToken: string,
  applicationId: number,
): Promise<PoliticianApplicationDetail> {
  return apiJson<PoliticianApplicationDetail>(
    `/admin/politician-applications/${applicationId}/mark-paid`,
    { token: adminToken },
  );
}
