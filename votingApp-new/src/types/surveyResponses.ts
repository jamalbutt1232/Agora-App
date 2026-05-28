/** Milestone 3 — survey response types (aligned with backend `survey.responseType`). */

export type SurveyResponseType =
  | "SATISFACTION_5"
  | "LIKERT_5"
  | "BINARY_NULLABLE";

export type Rating1to5 = 1 | 2 | 3 | 4 | 5;

/** Binary: yes=1, no=0, don't know=null */
export type BinaryAnswer = 0 | 1 | null;

export function isScaleResponseType(
  rt: string | undefined | null,
): rt is "SATISFACTION_5" | "LIKERT_5" {
  return rt === "SATISFACTION_5" || rt === "LIKERT_5";
}

export function isBinaryResponseType(
  rt: string | undefined | null,
): rt is "BINARY_NULLABLE" {
  return !rt || rt === "BINARY_NULLABLE";
}

export function ratingColor(value: Rating1to5): string {
  if (value <= 2) return "#dc2626";
  if (value === 3) return "#ca8a04";
  return "#16a34a";
}
