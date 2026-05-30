import { describe, expect, it } from "vitest";

import {
  figureListKey,
  questionListKey,
  questionRowId,
  surveyListKey,
} from "../utils/listKeys";

describe("listKeys", () => {
  it("questionListKey prefers questionPollID", () => {
    expect(
      questionListKey({ questionPollID: 42, questionID: 1 }, 0),
    ).toBe("question-42-0");
  });

  it("questionListKey falls back through aliases", () => {
    expect(questionListKey({ qID: 7 }, 2)).toBe("question-7-2");
    expect(questionListKey({ questionID: 9 }, 1)).toBe("question-9-1");
  });

  it("questionListKey uses index when id missing", () => {
    expect(questionListKey({}, 3)).toBe("question-na-3");
    expect(questionListKey({ questionPollID: undefined }, 4)).toBe(
      "question-na-4",
    );
  });

  it("duplicate missing ids stay unique by index", () => {
    const a = questionListKey({}, 0);
    const b = questionListKey({}, 1);
    expect(a).not.toBe(b);
  });

  it("surveyListKey handles legacy surveryID typo", () => {
    expect(surveyListKey({ surveryID: 5 }, 0)).toBe("survey-5-0");
  });

  it("figureListKey uses pfID fallback", () => {
    expect(figureListKey({ pfID: 12 }, 0)).toBe("figure-12-0");
  });

  it("questionRowId resolves navigation id", () => {
    expect(questionRowId({ questionPollID: 3 })).toBe(3);
    expect(questionRowId({ qID: "8" })).toBe(8);
    expect(questionRowId({})).toBeNull();
  });

  it("questionRowId is case-insensitive", () => {
    expect(questionRowId({ QuestionPollID: 11 })).toBe(11);
  });
});
