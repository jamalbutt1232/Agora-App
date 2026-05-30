import type { PublicFigureListRow } from "../services/publicFigureService";

export function publicFigureHasVoted(row: PublicFigureListRow | undefined): boolean {
  if (!row) return false;
  if (row.isLiked || row.isDisliked) return true;
  if (row.isGoldenvote === 1 || row.isGoldenvote === true) return true;
  if (row.answer === 1 || row.answer === true) return true;
  if (row.answer === 0 || row.answer === false) return true;
  return false;
}
