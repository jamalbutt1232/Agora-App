/** Stable React list keys when API id fields may be missing or aliased. */

export function fieldValue(
  item: Record<string, unknown>,
  fields: readonly string[],
): unknown {
  for (const field of fields) {
    const raw = item[field];
    if (raw != null && raw !== "") return raw;
  }
  for (const key of Object.keys(item)) {
    for (const field of fields) {
      if (key.toLowerCase() === field.toLowerCase()) {
        const raw = item[key];
        if (raw != null && raw !== "") return raw;
      }
    }
  }
  return undefined;
}

function pickId(
  item: Record<string, unknown>,
  fields: readonly string[],
): string | null {
  const raw = fieldValue(item, fields);
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s || s === "undefined" || s === "null") return null;
  return s;
}

function parseNumericId(raw: unknown): number | null {
  if (raw == null || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(String(raw).trim());
  return Number.isFinite(n) ? n : null;
}

export function questionListKey(
  item: Record<string, unknown>,
  index: number,
): string {
  const id = pickId(item, ["questionPollID", "questionID", "qID", "id"]);
  return `question-${id ?? "na"}-${index}`;
}

export function surveyListKey(
  item: Record<string, unknown>,
  index: number,
): string {
  const id = pickId(item, ["surveyID", "surveryID", "id"]);
  return `survey-${id ?? "na"}-${index}`;
}

export function figureListKey(
  item: Record<string, unknown>,
  index: number,
): string {
  const id = pickId(item, ["figureID", "pfID", "id"]);
  return `figure-${id ?? "na"}-${index}`;
}

/** Resolve consultation id for navigation / API calls. */
export function questionRowId(item: Record<string, unknown>): number | null {
  return parseNumericId(
    fieldValue(item, ["questionPollID", "questionID", "qID", "id"]),
  );
}

export function surveyRowId(item: Record<string, unknown>): number | null {
  return parseNumericId(fieldValue(item, ["surveyID", "surveryID", "id"]));
}

export function figureRowId(item: Record<string, unknown>): number | null {
  return parseNumericId(fieldValue(item, ["figureID", "pfID", "id"]));
}
