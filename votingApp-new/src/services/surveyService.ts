import { apiRoutes } from "../constants/apiRoutes";
import type { SurveyResponseType } from "../types/surveyResponses";
import { isScaleResponseType } from "../types/surveyResponses";
import { useAuthStore } from "../store/authStore";

import { postUserForm } from "./userFormPost";

export type SurveyListRow = {
  surveyID: number;
  surveyText: string;
  questionText?: string | null;
  details?: string | null;
  topicID?: number | null;
  topicSlug?: string | null;
  topicSortOrder?: number | null;
  topicNameKey?: string | null;
  responseType?: SurveyResponseType | string;
  endDate: string;
  creationDate?: string;
  user_answer?: number | null;
  user_has_voted: number | boolean;
  /** Scale aggregates */
  avg_rating?: number | string | null;
  count_1?: number | string | null;
  count_2?: number | string | null;
  count_3?: number | string | null;
  count_4?: number | string | null;
  count_5?: number | string | null;
  count_null?: number | string | null;
  /** Binary aggregates */
  count_yes?: number | string | null;
  count_no?: number | string | null;
  count_unknown?: number | string | null;
  /** Legacy aliases */
  count_true: number | string;
  count_false: number | string;
  resultsPublic?: number;
  seeResultsBeforeVoting?: number;
  [key: string]: unknown;
};

function requireUserId(): string {
  const id = useAuthStore.getState().session?.userId;
  if (!id) throw new Error("Not logged in");
  return id;
}

/** `POST /user/getSurveys` */
export async function fetchSurveys(): Promise<SurveyListRow[]> {
  const raw = await postUserForm(apiRoutes.user.getSurveys, {
    userID: requireUserId(),
  });
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for getSurveys");
  }
  return raw as SurveyListRow[];
}

export async function submitSurveyResponse(input: {
  surveyId: number | string;
  responseType: SurveyResponseType | string;
  rating?: number;
  vote?: 0 | 1 | null;
}) {
  const body: Record<string, string> = {
    sID: String(input.surveyId),
    userID: requireUserId(),
  };
  const rt = String(input.responseType);
  if (isScaleResponseType(rt)) {
    if (input.rating == null) {
      throw new Error("rating required");
    }
    body.rating = String(input.rating);
  } else if (input.vote === 0 || input.vote === 1) {
    body.vote = String(input.vote);
  }
  return postUserForm(apiRoutes.user.voteOnSurvey, body);
}

export type SurveyResultsBucket = {
  hidden?: boolean;
  response_count?: number;
  avg_rating?: number | null;
  count_1?: number;
  count_2?: number;
  count_3?: number;
  count_4?: number;
  count_5?: number;
  count_yes?: number;
  count_no?: number;
  count_unknown?: number;
  pct_yes?: number | null;
  pct_no?: number | null;
  cityID?: number;
  provinceID?: number;
};

export type SurveyResultsPayload = {
  surveyID: number;
  responseType: string;
  resultsVisible: boolean;
  minBucketSize: number;
  national: SurveyResultsBucket | null;
  region: SurveyResultsBucket | null;
  municipality: SurveyResultsBucket | null;
};

/** `POST /user/getSurveyResults` — breakdown by municipality / province / national. */
export async function fetchSurveyResults(
  surveyId: number | string,
): Promise<SurveyResultsPayload> {
  const raw = await postUserForm(apiRoutes.user.getSurveyResults, {
    sID: String(surveyId),
    userID: requireUserId(),
  });
  if (!raw || typeof raw !== "object") {
    throw new Error("Unexpected response for getSurveyResults");
  }
  return raw as SurveyResultsPayload;
}

/** @deprecated Use submitSurveyResponse */
export async function voteOnSurvey(input: {
  surveyId: number | string;
  vote: 0 | 1;
}) {
  return submitSurveyResponse({
    surveyId: input.surveyId,
    responseType: "BINARY_NULLABLE",
    vote: input.vote,
  });
}

function hidden(v: unknown): boolean {
  return v === "hidden" || v === null || v === undefined;
}

export function surveyUserHasVoted(row: SurveyListRow): boolean {
  const v = row.user_has_voted;
  if (typeof v === "boolean") return v;
  return Number(v) !== 0;
}

export function surveyUserRating(row: SurveyListRow): number | null {
  const a = row.user_answer;
  if (a == null || a === "") return null;
  const n = Number(a);
  return Number.isFinite(n) ? n : null;
}

/** Parse aggregates for UI (hidden → omit). */
export function surveyScaleStats(row: SurveyListRow): {
  avg: number | null;
  distribution: number[];
  hidden: boolean;
} {
  if (hidden(row.avg_rating)) {
    return { avg: null, distribution: [], hidden: true };
  }
  const dist = [1, 2, 3, 4, 5].map((i) => {
    const key = `count_${i}` as keyof SurveyListRow;
    const v = row[key];
    return hidden(v) ? 0 : Number(v) || 0;
  });
  const avg = Number(row.avg_rating);
  return {
    avg: Number.isFinite(avg) ? avg : null,
    distribution: dist,
    hidden: false,
  };
}

export function surveyBinaryStats(row: SurveyListRow): {
  yes: number;
  no: number;
  unknown: number;
  hidden: boolean;
} {
  const yt = row.count_yes ?? row.count_true;
  const nt = row.count_no ?? row.count_false;
  if (hidden(yt) || hidden(nt)) {
    return { yes: 0, no: 0, unknown: 0, hidden: true };
  }
  return {
    yes: Number(yt) || 0,
    no: Number(nt) || 0,
    unknown: Number(row.count_unknown) || 0,
    hidden: false,
  };
}

/** @deprecated */
export function surveyVoteCounts(row: SurveyListRow): {
  yes: number;
  no: number;
  hidden: boolean;
} {
  const b = surveyBinaryStats(row);
  return { yes: b.yes, no: b.no, hidden: b.hidden };
}
