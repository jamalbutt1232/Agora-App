import type {
  ConsultationEditorialStatus,
  ConsultationRequest,
  ConsultationRequestDetail,
  ConsultationStatusHistoryEntry,
  PoliticianSubmitter,
} from "@/types/consultation";
import { apiGet, apiJson } from "./client";
import { asArray, asBool, asNumberArray, asString } from "./normalize";

export function normalizePoliticianSubmitter(raw: unknown): PoliticianSubmitter | null {
  if (raw == null || typeof raw !== "object") {
    return null;
  }
  const r = raw as Record<string, unknown>;
  return {
    id: Number(r.id) || 0,
    fullName: asString(r.fullName),
    email: asString(r.email),
    role: asString(r.role),
    organization: asString(r.organization),
    territoryType: asString(r.territoryType),
    territoryLabel: asString(r.territoryLabel),
  };
}

export function normalizeHistoryEntry(raw: unknown): ConsultationStatusHistoryEntry {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    status: asString(r.status),
    note: asString(r.note),
    changedAt: asString(r.changedAt),
    changedByAdminID:
      r.changedByAdminID == null ? null : Number(r.changedByAdminID) || null,
  };
}

export function normalizeConsultationRequest(raw: unknown): ConsultationRequest {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    id: Number(r.id) || 0,
    title: asString(r.title),
    details: asString(r.details),
    endDate: asString(r.endDate),
    startDate: r.startDate == null ? null : asString(r.startDate),
    resultsPublic: asBool(r.resultsPublic),
    seeResultsBeforeVoting: asBool(r.seeResultsBeforeVoting),
    isActive: asBool(r.isActive),
    status: (asString(r.status, "pending_review") ||
      "pending_review") as ConsultationEditorialStatus,
    rejectionReason: asString(r.rejectionReason),
    internalNotes: asString(r.internalNotes),
    submittedAt: asString(r.submittedAt),
    reviewedAt: r.reviewedAt == null ? null : asString(r.reviewedAt),
    cityIds: asNumberArray(r.cityIds),
    politician: normalizePoliticianSubmitter(r.politician),
  };
}

export function normalizeConsultationDetail(raw: unknown): ConsultationRequestDetail {
  const base = normalizeConsultationRequest(raw);
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return {
    ...base,
    history: asArray<unknown>(r.history).map(normalizeHistoryEntry),
  };
}

export async function fetchConsultationRequests(
  adminToken: string,
  filters?: { status?: ConsultationEditorialStatus | "all"; search?: string },
): Promise<ConsultationRequest[]> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }
  const qs = params.toString();
  const data = await apiGet<unknown>(
    `/admin/consultation-requests${qs ? `?${qs}` : ""}`,
    { token: adminToken },
  );
  return asArray<unknown>(data).map(normalizeConsultationRequest);
}

export async function fetchConsultationRequestDetail(
  adminToken: string,
  id: number,
): Promise<ConsultationRequestDetail> {
  const data = await apiGet<unknown>(
    `/admin/consultation-requests/${id}`,
    { token: adminToken },
  );
  return normalizeConsultationDetail(data);
}

export async function submitConsultationDecision(
  adminToken: string,
  requestId: number,
  action: "approve" | "reject" | "request_changes",
  payload?: { internalNotes?: string; rejectionReason?: string },
): Promise<ConsultationRequestDetail> {
  const path = `/admin/consultation-requests/${requestId}/${action === "request_changes" ? "request-changes" : action}`;
  return apiJson<unknown>(path, {
    token: adminToken,
    json: payload ?? {},
  }).then(normalizeConsultationDetail);
}
