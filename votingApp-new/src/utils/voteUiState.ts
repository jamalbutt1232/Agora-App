import type { BinaryAnswer, Rating1to5 } from "../types/surveyResponses";

/** Politician Like is locked when user already liked (non-golden). */
export function politicianLikeDisabled(
  currentVote: 0 | 1 | null,
  isGolden: boolean,
  voteBusy: boolean,
): boolean {
  return voteBusy || (currentVote === 1 && !isGolden);
}

/** Politician Dislike is locked when user already disliked. */
export function politicianDislikeDisabled(
  currentVote: 0 | 1 | null,
  isGolden: boolean,
  voteBusy: boolean,
): boolean {
  return voteBusy || (currentVote === 0 && !isGolden);
}

/** Golden is locked when already used on this figure, or used elsewhere. */
export function politicianGoldenDisabled(
  isGolden: boolean,
  goldenVoteUsed: boolean,
  voteBusy: boolean,
): boolean {
  return voteBusy || isGolden || (goldenVoteUsed && !isGolden);
}

/** True when tapping would not change the current politician vote. */
export function isSamePoliticianVote(
  vote: 0 | 1,
  goldenVote: 0 | 1,
  currentVote: 0 | 1 | null,
  isGolden: boolean,
): boolean {
  if (goldenVote === 1) {
    return isGolden;
  }
  if (isGolden) {
    return false;
  }
  return currentVote === vote;
}

export function consultationOptionDisabled(
  option: 0 | 1,
  currentAnswer: 0 | 1 | null,
  active: boolean,
  voteBusy: boolean,
): boolean {
  return !active || voteBusy || currentAnswer === option;
}

export function isSameConsultationVote(
  vote: 0 | 1,
  currentAnswer: 0 | 1 | null,
): boolean {
  return currentAnswer === vote;
}

export function ratingOptionDisabled(
  value: Rating1to5,
  committedRating: Rating1to5 | null,
  voteBusy: boolean,
  globallyDisabled = false,
): boolean {
  return globallyDisabled || voteBusy || committedRating === value;
}

export function isSameRatingVote(
  selected: Rating1to5,
  committedRating: Rating1to5 | null,
): boolean {
  return committedRating === selected;
}

export function binaryOptionDisabled(
  option: BinaryAnswer,
  committed: BinaryAnswer,
  voteBusy: boolean,
  globallyDisabled = false,
): boolean {
  return globallyDisabled || voteBusy || committed === option;
}

export function isSameBinaryVote(
  selected: BinaryAnswer,
  committed: BinaryAnswer,
): boolean {
  return committed === selected;
}
