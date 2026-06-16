import type { PollRequest, PollRequestDetail } from "@/types/consultation";

import { apiGet, apiJson } from "./client";

import {

  normalizeConsultationDetail,

  normalizeConsultationRequest,

} from "./consultations";

import { asArray, asString } from "./normalize";

import type { ConsultationEditorialStatus } from "@/types/consultation";



function normalizePollRequest(raw: unknown): PollRequest {

  const base = normalizeConsultationRequest(raw);

  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

  return {

    ...base,

    subtitle: r.subtitle == null ? null : asString(r.subtitle),

    responseType: r.responseType == null ? null : asString(r.responseType),

  };

}



function normalizePollDetail(raw: unknown): PollRequestDetail {

  return {

    ...normalizePollRequest(raw),

    history: normalizeConsultationDetail(raw).history,

  };

}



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

  const data = await apiGet<unknown>(`/admin/poll-requests${qs ? `?${qs}` : ""}`, {

    token: adminToken,

  });

  return asArray<unknown>(data).map(normalizePollRequest);

}



export async function fetchPollRequestDetail(

  adminToken: string,

  id: number,

): Promise<PollRequestDetail> {

  const data = await apiGet<unknown>(`/admin/poll-requests/${id}`, {

    token: adminToken,

  });

  return normalizePollDetail(data);

}



export async function submitPollDecision(

  adminToken: string,

  requestId: number,

  action: "approve" | "reject" | "request_changes",

  payload?: { internalNotes?: string; rejectionReason?: string },

): Promise<PollRequestDetail> {

  const path = `/admin/poll-requests/${requestId}/${action === "request_changes" ? "request-changes" : action}`;

  return apiJson<unknown>(path, {

    token: adminToken,

    json: payload ?? {},

  }).then(normalizePollDetail);

}

