import type { PublicFigureListRow } from "../services/publicFigureService";

export function publicFigureHasVoted(row: PublicFigureListRow | undefined): boolean {
  if (!row) return false;
  if (row.hasVoted === true) return true;
  if (row.isLiked || row.isDisliked) return true;
  if (row.isGoldenVote === 1 || row.isGoldenVote === true) return true;
  if (row.isGoldenvote === 1 || row.isGoldenvote === true) return true;
  if (row.currentVote === 0 || row.currentVote === 1) return true;
  if (row.answer === 1 || row.answer === true) return true;
  if (row.answer === 0 || row.answer === false) return true;
  return false;
}

export function publicFigureGoldenVote(row: PublicFigureListRow | undefined): boolean {
  if (!row) return false;
  return row.isGoldenVote === 1 || row.isGoldenVote === true || row.isGoldenvote === 1 || row.isGoldenvote === true;
}

/** Current like (1) or dislike (0), or null if not voted. */
export function publicFigureCurrentVote(
  row: PublicFigureListRow | undefined,
): 0 | 1 | null {
  if (!row) return null;
  if (row.currentVote === 0 || row.currentVote === 1) return row.currentVote;
  if (row.isLiked) return 1;
  if (row.isDisliked) return 0;
  if (row.answer === 1 || row.answer === true) return 1;
  if (row.answer === 0 || row.answer === false) return 0;
  return null;
}
