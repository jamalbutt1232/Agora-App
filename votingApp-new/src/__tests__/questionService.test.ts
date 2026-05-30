import { describe, expect, it } from "vitest";

import { normalizeQuestionRow } from "../services/questionService";

describe("normalizeQuestionRow", () => {
  it("maps questionPollID from API row", () => {
    const row = normalizeQuestionRow({
      questionPollID: 5,
      QuestionText: "Test?",
    });
    expect(row.questionPollID).toBe(5);
    expect(row.QuestionText).toBe("Test?");
  });

  it("accepts alternate id and text keys", () => {
    const row = normalizeQuestionRow({
      qID: "12",
      questionText: "Alt text",
    });
    expect(row.questionPollID).toBe(12);
    expect(row.QuestionText).toBe("Alt text");
  });
});
