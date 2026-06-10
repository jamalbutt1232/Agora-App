import { describe, expect, it } from "vitest";

import {
  consultationOptionDisabled,
  isSameConsultationVote,
  isSamePoliticianVote,
  isSameRatingVote,
  politicianDislikeDisabled,
  politicianGoldenDisabled,
  politicianLikeDisabled,
  ratingOptionDisabled,
} from "../utils/voteUiState";

describe("voteUiState — politician", () => {
  it("existing Like disables only Like", () => {
    expect(politicianLikeDisabled(1, false, false)).toBe(true);
    expect(politicianDislikeDisabled(1, false, false)).toBe(false);
    expect(politicianGoldenDisabled(false, false, false)).toBe(false);
  });

  it("existing Dislike disables only Dislike", () => {
    expect(politicianDislikeDisabled(0, false, false)).toBe(true);
    expect(politicianLikeDisabled(0, false, false)).toBe(false);
    expect(politicianGoldenDisabled(false, false, false)).toBe(false);
  });

  it("existing Golden disables only Golden", () => {
    expect(politicianGoldenDisabled(true, false, false)).toBe(true);
    expect(politicianLikeDisabled(1, true, false)).toBe(false);
    expect(politicianDislikeDisabled(1, true, false)).toBe(false);
  });

  it("same politician vote is detected and skipped", () => {
    expect(isSamePoliticianVote(1, 0, 1, false)).toBe(true);
    expect(isSamePoliticianVote(0, 0, 0, false)).toBe(true);
    expect(isSamePoliticianVote(1, 1, 1, true)).toBe(true);
    expect(isSamePoliticianVote(0, 0, 1, false)).toBe(false);
    expect(isSamePoliticianVote(1, 0, 0, false)).toBe(false);
  });
});

describe("voteUiState — consultation", () => {
  it("selected option is disabled only for that option", () => {
    expect(consultationOptionDisabled(1, 1, true, false)).toBe(true);
    expect(consultationOptionDisabled(0, 1, true, false)).toBe(false);
    expect(consultationOptionDisabled(0, 0, true, false)).toBe(true);
    expect(consultationOptionDisabled(1, 0, true, false)).toBe(false);
  });

  it("same consultation vote is detected", () => {
    expect(isSameConsultationVote(1, 1)).toBe(true);
    expect(isSameConsultationVote(0, 1)).toBe(false);
  });
});

describe("voteUiState — rating", () => {
  it("existing rating 5 disables only 5", () => {
    expect(ratingOptionDisabled(5, 5, false)).toBe(true);
    expect(ratingOptionDisabled(4, 5, false)).toBe(false);
    expect(ratingOptionDisabled(1, 5, false)).toBe(false);
  });

  it("existing rating 3 disables only 3", () => {
    expect(ratingOptionDisabled(3, 3, false)).toBe(true);
    expect(ratingOptionDisabled(5, 3, false)).toBe(false);
  });

  it("selecting another rating is not the same vote", () => {
    expect(isSameRatingVote(4, 5)).toBe(false);
    expect(isSameRatingVote(5, 5)).toBe(true);
  });
});
