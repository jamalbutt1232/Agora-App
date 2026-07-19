import { apiRoutes } from "../constants/apiRoutes";
import { useAuthStore } from "../store/authStore";

import { publicFigurePictureUri } from "../utils/imageUri";

import { postUserForm } from "./userFormPost";

function rawPictureFromRow(row: PublicFigureListRow): string | null | undefined {
  const candidates = [
    row.picture,
    row.Picture,
    row.profileImage,
    row.imageUrl,
    row.publicUrl,
  ];
  for (const value of candidates) {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed && trimmed !== "null" && trimmed !== "undefined") {
        return trimmed;
      }
    }
  }
  return null;
}

function normalizeFigureRow(row: PublicFigureListRow): PublicFigureListRow {
  const pic = publicFigurePictureUri(rawPictureFromRow(row)) ?? null;
  return { ...row, picture: pic };
}

export type PublicFigureListRow = {
  figureID: number;
  PFname: string;
  picture?: string | null;
  /** Alternate API casing / legacy field names before normalization. */
  Picture?: string | null;
  profileImage?: string | null;
  imageUrl?: string | null;
  publicUrl?: string | null;
  /** Raw vote from join; UI uses `isLiked` / `isDisliked`. */
  answer?: boolean | number | null;
  designation?: string | null;
  cityID?: number | null;
  /** Joined from `city.cityName` when available. */
  cityName?: string | null;
  /** Municipality / territory label from catalog import. */
  territoryLabel?: string | null;
  /** Optional m/f/u from API when present. */
  gender?: string | null;
  isGoldenvote?: number | boolean | null;
  isGoldenVote?: number | boolean | null;
  goldenVoteUsed?: boolean;
  hasVoted?: boolean;
  currentVote?: 0 | 1 | null;
  isLiked?: boolean;
  isDisliked?: boolean;
  isVerified?: boolean | number | null;
  isOwnProfile?: boolean | number | null;
  [key: string]: unknown;
};

/** Municipality label for filters: city name, then territory label. */
export function figureMunicipalityLabel(
  row: PublicFigureListRow,
): string {
  const city = String(row.cityName ?? "").trim();
  if (city) return city;
  const territory = String(row.territoryLabel ?? "").trim();
  return territory;
}

export type VoteFrequencyRow = {
  answer: boolean | number | string;
  frequency: number;
  isGolden?: boolean | number;
};

export type TrendRow = {
  figureID?: number;
  answer?: boolean | number;
  frequency?: number;
  recordDate?: string;
  [key: string]: unknown;
};

export type RankingBlock = { figureID: number; ranking: number };

/** Success body from `POST /user/voteOnPublicFigure`. */
export type VoteOnPublicFigureResult = {
  ["votes remaining"]?: number;
  message?: string;
  action?: "created" | "updated";
  hasVoted?: boolean;
  currentVote?: 0 | 1 | null;
  isGoldenVote?: 0 | 1;
  goldenVoteUsed?: boolean;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

/** Backend returns `[likeBlock, dislikeBlock]` where each block may be an array **or** a single row object (see Swagger). */
function normalizeRankingChunk(chunk: unknown): RankingBlock[] {
  if (chunk == null) return [];
  const rows: unknown[] = Array.isArray(chunk) ? chunk : [chunk];
  const out: RankingBlock[] = [];
  for (const row of rows) {
    if (!isRecord(row)) continue;
    const figureID = Number(row.figureID);
    const ranking = Number(row.ranking);
    if (!Number.isFinite(figureID) || !Number.isFinite(ranking)) continue;
    out.push({ figureID, ranking });
  }
  return out;
}

function requireUserId(): string {
  const id = useAuthStore.getState().session?.userId;
  if (!id) throw new Error("Not logged in");
  return id;
}

/** Browseable figures + current user vote flags (`POST /user/getPublicFigures`). */
export async function fetchPublicFigures(): Promise<PublicFigureListRow[]> {
  const raw = await postUserForm(apiRoutes.user.getPublicFigures, {
    userID: requireUserId(),
  });
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for getPublicFigures");
  }
  return (raw as PublicFigureListRow[]).map(normalizeFigureRow);
}

/** Single figure row (`POST /user/getPublicFigure`). */
export async function fetchPublicFigureDetail(pfID: string | number) {
  const raw = await postUserForm(apiRoutes.user.getPublicFigure, {
    pfID: String(pfID),
  });
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for getPublicFigure");
  }
  return (raw as PublicFigureListRow[]).map(normalizeFigureRow);
}

export async function voteOnPublicFigure(input: {
  figureID: number | string;
  vote: 0 | 1;
  goldenVote: 0 | 1;
}): Promise<VoteOnPublicFigureResult> {
  const raw = await postUserForm(apiRoutes.user.voteOnPublicFigure, {
    figureID: String(input.figureID),
    userID: requireUserId(),
    vote: String(input.vote),
    goldenVote: String(input.goldenVote),
  });
  if (!isRecord(raw)) {
    throw new Error("Unexpected response for voteOnPublicFigure");
  }
  return raw as VoteOnPublicFigureResult;
}

export async function fetchPublicFigureVotes(
  figureID: string | number,
): Promise<VoteFrequencyRow[]> {
  const raw = await postUserForm(apiRoutes.user.getPublicFigureVotes, {
    figureID: String(figureID),
  });
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for getPublicFigureVotes");
  }
  return raw as VoteFrequencyRow[];
}

/**
 * Like-rank and dislike-rank for one figure (`POST /user/likesDislikesRanking`).
 * Response is a two-element array; each element may be a row array **or** a single `{ figureID, ranking }` object.
 */
export async function fetchLikesDislikesRanking(
  pfID: string | number,
): Promise<[RankingBlock[], RankingBlock[]]> {
  const raw = await postUserForm(apiRoutes.user.likesDislikesRanking, {
    pfID: String(pfID),
  });
  if (!Array.isArray(raw) || raw.length < 2) {
    throw new Error("Unexpected response for likesDislikesRanking");
  }
  return [
    normalizeRankingChunk(raw[0]),
    normalizeRankingChunk(raw[1]),
  ];
}

export async function fetchPublicFigureTrend(
  figureID: string | number,
): Promise<TrendRow[]> {
  const raw = await postUserForm(apiRoutes.user.getPublicFigureTrend, {
    figureID: String(figureID),
  });
  if (!Array.isArray(raw)) {
    throw new Error("Unexpected response for getPublicFigureTrend");
  }
  return raw as TrendRow[];
}
