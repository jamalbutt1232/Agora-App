import { useQuery } from "@tanstack/react-query";

import { apiRoutes } from "../constants/apiRoutes";
import { apiClient } from "./apiClient";
import { getAuthToken } from "../store/authStore";

export type PoliticianBallotSubmission = {
  id: number;
  title: string;
  details?: string;
  status: string;
  isLive?: boolean;
  submittedAt?: string;
  endDate?: string;
  adminFeedback?: string | null;
  rejectionReason?: string | null;
};

export type PoliticianSubmissionsBundle = {
  consultations: PoliticianBallotSubmission[];
  polls: PoliticianBallotSubmission[];
};

export type ConsultationSubmissionInput = {
  cityID: string;
  qText: string;
  endDate: string;
  details: string;
};

export type PollSubmissionInput = {
  questionText: string;
  endDate: string;
  details: string;
  sText?: string;
  responseType: "BINARY_NULLABLE" | "LIKERT_5" | "SATISFACTION_5";
  topicID?: string;
};

async function postPoliticianForm(
  path: string,
  body: Record<string, string>,
): Promise<{ data: unknown; status: number }> {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(body)) {
    params.set(k, v);
  }
  const { data, status } = await apiClient.post(path, params.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    validateStatus: () => true,
  });
  return { data, status };
}

function parseError(data: unknown, status: number, fallback: string): Error {
  if (typeof data === "object" && data && "error" in data) {
    return new Error(String((data as { error: string }).error));
  }
  return new Error(`${fallback} (${status})`);
}

export async function fetchMyBallotSubmissions(): Promise<PoliticianSubmissionsBundle> {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");
  const { data, status } = await apiClient.get(apiRoutes.politician.mySubmissions, {
    headers: { Authorization: `Bearer ${token}` },
    validateStatus: () => true,
  });
  if (status >= 400) {
    throw parseError(data, status, "Failed to load submissions");
  }
  const body = data as PoliticianSubmissionsBundle;
  return {
    consultations: Array.isArray(body.consultations) ? body.consultations : [],
    polls: Array.isArray(body.polls) ? body.polls : [],
  };
}

export function useMyBallotSubmissions(enabled: boolean) {
  return useQuery({
    queryKey: ["myBallotSubmissions"],
    queryFn: fetchMyBallotSubmissions,
    enabled,
  });
}

export async function submitPoliticianConsultation(
  input: ConsultationSubmissionInput,
): Promise<{ consultationId: number; status: string }> {
  const { data, status } = await postPoliticianForm(apiRoutes.politician.submitConsultation, {
    cityID: input.cityID,
    qText: input.qText.trim(),
    endDate: input.endDate.trim(),
    details: input.details.trim(),
    srbv: "1",
    resultsPublic: "1",
  });
  if (status >= 400) {
    throw parseError(data, status, "Consultation submission failed");
  }
  const body = data as { consultationId?: number; status?: string };
  return {
    consultationId: Number(body.consultationId ?? 0),
    status: String(body.status ?? "pending_review"),
  };
}

export async function submitPoliticianPoll(
  input: PollSubmissionInput,
): Promise<{ pollId: number; status: string }> {
  const questionText = input.questionText.trim();
  const payload: Record<string, string> = {
    questionText,
    sText: (input.sText?.trim() || questionText).trim(),
    endDate: input.endDate.trim(),
    details: input.details.trim(),
    srbv: "1",
    resultsPublic: "1",
    responseType: input.responseType,
  };
  if (input.topicID?.trim()) {
    payload.topicID = input.topicID.trim();
  }
  const { data, status } = await postPoliticianForm(apiRoutes.politician.submitPoll, payload);
  if (status >= 400) {
    throw parseError(data, status, "Poll submission failed");
  }
  const body = data as { pollId?: number; status?: string };
  return {
    pollId: Number(body.pollId ?? 0),
    status: String(body.status ?? "pending_review"),
  };
}
