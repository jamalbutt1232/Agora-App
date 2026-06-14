import { useQuery } from "@tanstack/react-query";

import { apiRoutes } from "../constants/apiRoutes";
import { postUserForm } from "./userFormPost";
import { publicFigurePictureUri } from "../utils/imageUri";

export type RankingFigureRow = {
  figureID: number;
  PFname: string;
  picture?: string | null;
  designation?: string | null;
  likes?: number;
  dislikes?: number;
  totalVotes?: number;
  [key: string]: unknown;
};

export type RankingsBundle = {
  likes: RankingFigureRow[];
  dislikes: RankingFigureRow[];
  noVotes: RankingFigureRow[];
};

const DEFAULT_LIMIT = 30;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function normalizeRankingRow(row: Record<string, unknown>): RankingFigureRow {
  const figureID = Number(row.figureID ?? row.figureId);
  const pic = publicFigurePictureUri(
    typeof row.picture === "string" ? row.picture : null,
  );
  return {
    ...row,
    figureID,
    PFname: String(row.PFname ?? row.name ?? ""),
    picture: pic,
    designation:
      typeof row.designation === "string" ? row.designation : null,
    likes: row.likes != null ? Number(row.likes) : undefined,
    dislikes: row.dislikes != null ? Number(row.dislikes) : undefined,
    totalVotes: row.totalVotes != null ? Number(row.totalVotes) : undefined,
  };
}

function normalizeRankingList(raw: unknown): RankingFigureRow[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isRecord)
    .map(normalizeRankingRow)
    .filter((row) => Number.isFinite(row.figureID) && row.figureID > 0);
}

/** Top liked / disliked politicians (`POST /user/mostLikedDisliked`). */
export async function fetchMostLikedDisliked(
  limit = DEFAULT_LIMIT,
): Promise<RankingsBundle> {
  const raw = await postUserForm(apiRoutes.user.mostLikedDisliked, {
    limit: String(limit),
  });
  if (!Array.isArray(raw) || raw.length < 2) {
    throw new Error("Unexpected response for mostLikedDisliked");
  }
  return {
    likes: normalizeRankingList(raw[0]),
    dislikes: normalizeRankingList(raw[1]),
    noVotes: raw.length >= 3 ? normalizeRankingList(raw[2]) : [],
  };
}

export function useRankingsQuery(limit = DEFAULT_LIMIT) {
  return useQuery({
    queryKey: ["rankings", limit],
    queryFn: () => fetchMostLikedDisliked(limit),
  });
}
