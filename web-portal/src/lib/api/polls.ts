import type {
  ConsultationEditorialStatus,
  PollRequest,
  PollRequestDetail,
} from "@/types/consultation";
import { apiGet, apiJson } from "./client";

export async function fetchPollRequests(
  adminToken: string,
  filters?: { status?: ConsultationEditorialStatus | "all"; search?: string },
): Promise<PollRequest[]> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (filters?.search?.trim()) {
    params.set("search", filters.search.trim());
  }
  const qs = params.toString();
  return apiGet<PollRequest[]>(`/admin/poll-requests${qs ? `?${qs}` : ""}`, {
    token: adminToken,
  });
}

export async function fetchPollRequestDetail(
  adminToken: string,
  id: number,
): Promise<PollRequestDetail> {
  return apiGet<PollRequestDetail>(`/admin/poll-requests/${id}`, {
    token: adminToken,
  });
}

export async function submitPollDecision(
  adminToken: string,
  requestId: number,
  action: "approve" | "reject" | "request_changes",
  payload?: { internalNotes?: string; rejectionReason?: string },
): Promise<PollRequestDetail> {
  const path = `/admin/poll-requests/${requestId}/${action === "request_changes" ? "request-changes" : action}`;
  return apiJson<PollRequestDetail>(path, {
    token: adminToken,
    json: payload ?? {},
  });
}
