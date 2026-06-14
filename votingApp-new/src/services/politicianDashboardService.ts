import { useQuery } from "@tanstack/react-query";

import { apiRoutes } from "../constants/apiRoutes";
import type { TrendRow } from "./publicFigureService";
import { apiClient } from "./apiClient";
import { getAuthToken } from "../store/authStore";

export type BallotVoteCounts = {
  yesVotes: number;
  noVotes: number;
  abstainVotes: number;
  totalVotes: number;
  avgRating?: number | null;
  count1?: number;
  count2?: number;
  count3?: number;
  count4?: number;
  count5?: number;
};

export type PoliticianDashboardPublicFigure = {
  figureId: number;
  name: string;
  designation?: string | null;
  picture?: string | null;
  likes: number;
  dislikes: number;
  goldenVotes: number;
  trend: TrendRow[];
};

export type PoliticianDashboardConsultation = {
  id: number;
  title: string;
  details?: string;
  endDate?: string | null;
  votes: BallotVoteCounts;
};

export type PoliticianDashboardPoll = {
  id: number;
  title: string;
  questionText?: string;
  details?: string;
  endDate?: string | null;
  responseType: string;
  votes: BallotVoteCounts;
};

export type PoliticianDashboardBundle = {
  publicFigure: PoliticianDashboardPublicFigure | null;
  consultations: PoliticianDashboardConsultation[];
  polls: PoliticianDashboardPoll[];
};

export async function fetchPoliticianDashboard(): Promise<PoliticianDashboardBundle> {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");
  const { data, status } = await apiClient.get<unknown>(apiRoutes.politician.dashboard, {
    headers: { Authorization: `Bearer ${token}` },
    validateStatus: () => true,
  });
  if (status >= 400) {
    const err =
      typeof data === "object" && data && "error" in data
        ? String((data as { error: string }).error)
        : `Request failed (${status})`;
    throw new Error(err);
  }
  const body = data as Partial<PoliticianDashboardBundle>;
  return {
    publicFigure: body.publicFigure ?? null,
    consultations: Array.isArray(body.consultations) ? body.consultations : [],
    polls: Array.isArray(body.polls) ? body.polls : [],
  };
}

export function usePoliticianDashboard(enabled: boolean) {
  return useQuery({
    queryKey: ["politicianDashboard"],
    queryFn: fetchPoliticianDashboard,
    enabled,
  });
}
