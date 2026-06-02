import { apiRoutes } from "../constants/apiRoutes";
import { fieldValue, questionRowId } from "../utils/listKeys";
import { useAuthStore } from "../store/authStore";

import { postUserForm } from "./userFormPost";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

/** Map API aliases to stable `questionPollID` + text fields for list/detail. */
export function normalizeQuestionRow(raw: unknown): QuestionListRow {
  const row = isRecord(raw) ? raw : {};
  const questionPollID = questionRowId(row) ?? undefined;
  const text = String(
    fieldValue(row, ["QuestionText", "questionText", "qText"]) ?? "",
  );
  return {
    ...row,
    questionPollID,
    QuestionText: text,
    picture: (fieldValue(row, ["picture", "Picture"]) as string | null) ?? null,
    creationdate: String(fieldValue(row, ["creationdate", "creationDate"]) ?? ""),
    endDate: String(fieldValue(row, ["endDate", "EndDate"]) ?? ""),
    details: (fieldValue(row, ["details", "Details"]) as string | null) ?? null,
  };
}

function normalizeQuestionList(raw: unknown): QuestionListRow[] {
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected questions response");
  }
  return raw.map(normalizeQuestionRow);
}

export type QuestionVoteFrequencyRow = {
  answer: boolean | number | string;
  frequency: number;
};

export type QuestionListRow = {
  questionPollID?: number;
  questionID?: number;
  qID?: number;
  QuestionText: string;
  picture?: string | null;
  creationdate?: string;
  endDate?: string;
  answer?: boolean | number | null;
  hasVoted?: boolean;
  userAnswer?: 0 | 1 | null;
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
  return normalizeQuestionList(raw);
}

export async function fetchQuestionsByCity(cityID: string | number) {
  const raw = await postUserForm(apiRoutes.user.getQuestionByCity, {
    cityID: String(cityID),
  });
  return normalizeQuestionList(raw);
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

/** Whether the signed-in user already answered this consultation row. */
export function questionUserHasVoted(row: QuestionListRow | undefined): boolean {
  if (!row) return false;
  return questionUserAnswer(row) != null;
}

/** Current yes (1) or no (0), or null if not voted. */
export function questionUserAnswer(
  row: QuestionListRow | undefined,
): 0 | 1 | null {
  if (!row) return null;
  const a = row.userAnswer ?? row.answer;
  if (a === 1 || a === true || a === "1") return 1;
  if (a === 0 || a === false || a === "0") return 0;
  return null;
}

export async function voteOnQuestion(input: {
  questionID: number | string;
  vote: 0 | 1;
}): Promise<{ message?: string; action?: "created" | "updated" }> {
  const raw = await postUserForm(apiRoutes.user.voteOnQuestion, {
    questionID: String(input.questionID),
    userID: requireUserId(),
    vote: String(input.vote),
  });
  if (typeof raw !== "object" || raw === null) {
    throw new Error("Unexpected response for voteOnQuestion");
  }
  return raw as { message?: string; action?: "created" | "updated" };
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
