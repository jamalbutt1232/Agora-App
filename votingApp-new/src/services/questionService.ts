import { apiRoutes } from "../constants/apiRoutes";
import { useAuthStore } from "../store/authStore";

import { postUserForm } from "./userFormPost";

export type QuestionVoteFrequencyRow = {
  answer: boolean | number | string;
  frequency: number;
};

export type QuestionListRow = {
  questionPollID: number;
  QuestionText: string;
  picture?: string | null;
  creationdate?: string;
  endDate?: string;
  answer?: boolean | number | null;
  details?: string | null;
  cityID?: number | null;
  [key: string]: unknown;
};

/** Row from `POST /user/questionsInCityCount` (counts per city). */
export type QuestionCityCountRow = {
  cityID: number;
  count: number;
};

function requireUserId(): string {
  const id = useAuthStore.getState().session?.userId;
  if (!id) throw new Error("Not logged in");
  return id;
}

/** Questions for the user’s city + their vote (`POST /user/getAllQuestions`). */
export async function fetchAllQuestions(): Promise<QuestionListRow[]> {
  const raw = await postUserForm(apiRoutes.user.getAllQuestions, {
    userID: requireUserId(),
  });
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for getAllQuestions");
  }
  return raw as QuestionListRow[];
}

export async function fetchQuestionsByCity(cityID: string | number) {
  const raw = await postUserForm(apiRoutes.user.getQuestionByCity, {
    cityID: String(cityID),
  });
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for getQuestionByCity");
  }
  return raw as QuestionListRow[];
}

/** Per-city consultation counts (`POST /user/questionsInCityCount` — empty form body). */
export async function fetchQuestionsInCityCount(): Promise<
  QuestionCityCountRow[]
> {
  const raw = await postUserForm(apiRoutes.user.questionsInCityCount, {});
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for questionsInCityCount");
  }
  return raw as QuestionCityCountRow[];
}

export async function voteOnQuestion(input: {
  questionID: number | string;
  vote: 0 | 1;
}): Promise<{ message?: string }> {
  const raw = await postUserForm(apiRoutes.user.voteOnQuestion, {
    questionID: String(input.questionID),
    userID: requireUserId(),
    vote: String(input.vote),
  });
  if (typeof raw !== "object" || raw === null) {
    throw new Error("Unexpected response for voteOnQuestion");
  }
  return raw as { message?: string };
}

export async function fetchQuestionVotes(
  qID: string | number,
): Promise<QuestionVoteFrequencyRow[]> {
  const raw = await postUserForm(apiRoutes.user.getQuestionVotes, {
    qID: String(qID),
  });
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for getQuestionVotes");
  }
  return raw as QuestionVoteFrequencyRow[];
}

/** Resolve total consultations linked to a city from `questionsInCityCount` rows. */
export function consultationCountForCity(
  rows: QuestionCityCountRow[] | undefined,
  cityId: string,
): number | null {
  if (rows == null) return null;
  const cid = String(cityId).trim();
  if (!cid) return null;
  for (const r of rows) {
    if (String(r.cityID) === cid) return r.count;
  }
  return 0;
}
