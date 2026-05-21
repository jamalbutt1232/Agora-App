import { apiRoutes } from "../constants/apiRoutes";
import { useAuthStore } from "../store/authStore";

import { postUserForm } from "./userFormPost";

export type SurveyListRow = {
  surveyID: number;
  surveyText: string;
  details?: string | null;
  endDate: string;
  creationDate?: string;
  /** Vote counts; backend may send `"hidden"` when results are not public. */
  count_true: number | string;
  count_false: number | string;
  user_has_voted: number | boolean;
  resultsPublic?: number;
  seeResultsBeforeVoting?: number;
  [key: string]: unknown;
};

function requireUserId(): string {
  const id = useAuthStore.getState().session?.userId;
  if (!id) throw new Error("Not logged in");
  return id;
}

/** `POST /user/getSurveys` — Flutter `surveysList_screen.dart`. */
export async function fetchSurveys(): Promise<SurveyListRow[]> {
  const raw = await postUserForm(apiRoutes.user.getSurveys, {
    userID: requireUserId(),
  });
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for getSurveys");
  }
  return raw as SurveyListRow[];
}

export async function voteOnSurvey(input: {
  surveyId: number | string;
  vote: 0 | 1;
}) {
  return postUserForm(apiRoutes.user.voteOnSurvey, {
    sID: String(input.surveyId),
    userID: requireUserId(),
    vote: String(input.vote),
  });
}

/** Parse `count_true` / `count_false` for UI (hidden → 0). */
export function surveyVoteCounts(row: SurveyListRow): {
  yes: number;
  no: number;
  hidden: boolean;
} {
  const yt = row.count_true;
  const nt = row.count_false;
  const hidden = yt === "hidden" || nt === "hidden";
  if (hidden) return { yes: 0, no: 0, hidden: true };
  return {
    yes: Number(yt) || 0,
    no: Number(nt) || 0,
    hidden: false,
  };
}

export function surveyUserHasVoted(row: SurveyListRow): boolean {
  const v = row.user_has_voted;
  if (typeof v === "boolean") return v;
  return Number(v) !== 0;
}
