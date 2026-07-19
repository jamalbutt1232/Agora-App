import { localizeBallotText } from "./ballotContentLocalize";

/** Extract i18n topic key embedded in seed slugs like `Topic: surveys.topics.roads`. */
function topicKeyFromSurveyText(raw: string): string | null {
  const trimmed = raw.trim();
  const prefixed = trimmed.match(/^Topic:\s*(surveys\.topics\.\w+)/i);
  if (prefixed?.[1]) return prefixed[1];
  if (trimmed.startsWith("surveys.topics.")) return trimmed;
  return null;
}

/** User-facing survey title (header + cards) — never raw i18n keys or seed slugs. */
export function surveyDisplayTitle(
  t: (key: string) => string,
  input: {
    surveyText: string;
    questionText?: string | null;
    topicNameKey?: string | null;
  },
  language?: string,
): string {
  const question = localizeBallotText(input.questionText, language);
  if (question) return question;

  const key =
    input.topicNameKey?.trim() ||
    topicKeyFromSurveyText(input.surveyText) ||
    null;
  if (key?.startsWith("surveys.topics.")) {
    return t(key);
  }

  const surveyText = input.surveyText.trim();
  if (surveyText.toLowerCase() === "survey") {
    return t("surveys.label");
  }
  return localizeBallotText(surveyText, language) || surveyText;
}

export function surveyNavTitle(
  t: (key: string) => string,
  input: {
    surveyText: string;
    questionText?: string | null;
    topicNameKey?: string | null;
  },
  maxLen = 28,
  language?: string,
): string {
  const title = surveyDisplayTitle(t, input, language);
  if (title.length <= maxLen) return title;
  return `${title.slice(0, maxLen - 1)}…`;
}

export function surveyTypeLabel(t: (key: string) => string): string {
  return t("surveys.label");
}
