import type {
  ConsultationEditorialStatus,
  ConsultationRequest,
  ConsultationRequestDetail,
} from "@/types/consultation";
import { apiGet, apiJson } from "./client";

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
  return apiGet<ConsultationRequest[]>(
    `/admin/consultation-requests${qs ? `?${qs}` : ""}`,
    { token: adminToken },
  );
}

export async function fetchConsultationRequestDetail(
  adminToken: string,
  id: number,
): Promise<ConsultationRequestDetail> {
  return apiGet<ConsultationRequestDetail>(
    `/admin/consultation-requests/${id}`,
    { token: adminToken },
  );
}

export async function submitConsultationDecision(
  adminToken: string,
  requestId: number,
  action: "approve" | "reject" | "request_changes",
  payload?: { internalNotes?: string; rejectionReason?: string },
): Promise<ConsultationRequestDetail> {
  const path = `/admin/consultation-requests/${requestId}/${action === "request_changes" ? "request-changes" : action}`;
  return apiJson<ConsultationRequestDetail>(path, {
    token: adminToken,
    json: payload ?? {},
  });
}
