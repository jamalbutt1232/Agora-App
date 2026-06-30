/**
 * Politician + admin verification API — Milestone 4 (real backend).
 */
import type { PoliticianApplicationDetail } from "@/types/admin";
import { normalizePaymentStatus } from "@/lib/constants/payment-status";
import type {
  PoliticianApplication,
  PoliticianPaymentStatus,
  PoliticianSession,
  PoliticianSignupPayload,
  PoliticianVerificationStatus,
  TerritoryType,
} from "@/types/politician";
import { apiFormPost, apiGet, apiJson } from "./client";
import { asArray, asBool, asString } from "./normalize";

function mapApplication<T extends { paymentStatus?: string | PoliticianPaymentStatus }>(
  row: T,
): T & { paymentStatus: PoliticianPaymentStatus } {
  return {
    ...row,
    paymentStatus: normalizePaymentStatus(row.paymentStatus),
  };
}

function normalizeApplication(raw: unknown): PoliticianApplication {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return mapApplication({
    id: Number(r.id) || 0,
    fullName: asString(r.fullName),
    email: asString(r.email),
    role: asString(r.role),
    organization: asString(r.organization),
    territoryType: asString(r.territoryType, "municipality") as TerritoryType,
    territoryLabel: asString(r.territoryLabel),
    officialSourceUrl:
      r.officialSourceUrl == null ? null : asString(r.officialSourceUrl),
    status: asString(r.status, "payment_pending") as PoliticianVerificationStatus,
    paymentStatus: normalizePaymentStatus(r.paymentStatus as string | undefined),
    paidAt: r.paidAt == null ? null : asString(r.paidAt),
    submittedAt: asString(r.submittedAt),
    decisionAt: r.decisionAt == null ? null : asString(r.decisionAt),
    internalNotes: r.internalNotes == null ? null : asString(r.internalNotes),
    paymentReference:
      r.paymentReference == null ? null : asString(r.paymentReference),
    figureId: r.figureId == null ? null : Number(r.figureId) || null,
  });
}

function normalizeApplicationDetail(raw: unknown): PoliticianApplicationDetail {
  const base = normalizeApplication(raw);
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    ...base,
    slaDueAt: r.slaDueAt == null ? undefined : asString(r.slaDueAt),
    slaOverdue: asBool(r.slaOverdue),
    history: asArray<{
      at: string;
      status: PoliticianVerificationStatus;
      note?: string;
    }>(r.history),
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

export type PoliticianDashboardPublicFigure = {
  figureId: number;
  name: string;
  designation?: string | null;
  picture?: string | null;
  likes: number;
  dislikes: number;
  goldenVotes?: number;
  trend?: Array<{
    recordDate?: string;
    answer?: number | string | boolean | null;
    frequency?: number;
    isGolden?: number | boolean | string | null;
    isGoldenvote?: number | boolean | string | null;
  }>;
};

export type PoliticianDashboardBundle = {
  publicFigure: PoliticianDashboardPublicFigure | null;
  consultations: unknown[];
  polls: unknown[];
};

export async function fetchPoliticianDashboard(
  token: string,
): Promise<PoliticianDashboardBundle> {
  return apiGet<PoliticianDashboardBundle>("/politician/dashboard", { token });
}

export async function fetchPoliticianStatus(
  token: string,
): Promise<PoliticianApplicationDetail> {
  const detail = await apiGet<unknown>("/politician/status", {
    token,
  });
  return normalizeApplicationDetail(detail);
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
  const data = await apiGet<unknown>(
    `/admin/politician-applications${qs ? `?${qs}` : ""}`,
    { token: adminToken },
  );
  return asArray<unknown>(data).map(normalizeApplication);
}

export async function fetchPoliticianApplicationDetail(
  adminToken: string,
  id: number,
): Promise<PoliticianApplicationDetail> {
  const detail = await apiGet<unknown>(
    `/admin/politician-applications/${id}`,
    { token: adminToken },
  );
  return normalizeApplicationDetail(detail);
}

export async function submitApplicationDecision(
  adminToken: string,
  applicationId: number,
  action: "approve" | "reject" | "request_changes",
  internalNotes?: string,
): Promise<PoliticianApplicationDetail> {
  const path = `/admin/politician-applications/${applicationId}/${action === "request_changes" ? "request-changes" : action}`;
  return apiJson<unknown>(path, {
    token: adminToken,
    json: { internalNotes: internalNotes ?? "" },
  }).then(normalizeApplicationDetail);
}

/** Dev/testing only until Stripe webhook marks payment. */
export async function markApplicationPaid(
  adminToken: string,
  applicationId: number,
): Promise<PoliticianApplicationDetail> {
  return apiJson<unknown>(
    `/admin/politician-applications/${applicationId}/mark-paid`,
    { token: adminToken },
  ).then(normalizeApplicationDetail);
}
