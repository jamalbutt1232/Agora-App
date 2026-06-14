import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiRoutes } from "../constants/apiRoutes";
import { useAuthStore } from "../store/authStore";
import type { PublicFigureListRow } from "./publicFigureService";
import { postUserForm } from "./userFormPost";

export type FavouriteConsultationRow = {
  questionPollID: number;
  QuestionText: string;
  details?: string | null;
  endDate?: string | null;
  picture?: string | null;
};

export type FavouritePollRow = {
  surveyID: number;
  surveyText?: string;
  questionText?: string;
  details?: string | null;
  endDate?: string | null;
  responseType?: string;
  topicNameKey?: string | null;
};

export type AllFavouritesBundle = {
  politicians: PublicFigureListRow[];
  consultations: FavouriteConsultationRow[];
  polls: FavouritePollRow[];
};

export const FAVOURITES_QUERY_KEY = ["allFavourites"] as const;

function requireUserId(): string {
  const id = useAuthStore.getState().session?.userId;
  if (!id) throw new Error("Not logged in");
  return id;
}

export async function fetchAllFavourites(): Promise<AllFavouritesBundle> {
  const raw = await postUserForm(apiRoutes.user.getAllFavourites, {
    userID: requireUserId(),
  });
  const body = raw as Partial<AllFavouritesBundle>;
  return {
    politicians: Array.isArray(body.politicians) ? body.politicians : [],
    consultations: Array.isArray(body.consultations) ? body.consultations : [],
    polls: Array.isArray(body.polls) ? body.polls : [],
  };
}

export function useAllFavourites(enabled = true) {
  const token = useAuthStore((s) => s.session?.token);
  return useQuery({
    queryKey: FAVOURITES_QUERY_KEY,
    queryFn: fetchAllFavourites,
    enabled: enabled && Boolean(token),
  });
}

export type FavouriteKind = "figure" | "consultation" | "poll";

function figureIds(bundle: AllFavouritesBundle | undefined): Set<number> {
  return new Set((bundle?.politicians ?? []).map((p) => Number(p.figureID)));
}

function consultationIds(bundle: AllFavouritesBundle | undefined): Set<number> {
  return new Set((bundle?.consultations ?? []).map((c) => Number(c.questionPollID)));
}

function pollIds(bundle: AllFavouritesBundle | undefined): Set<number> {
  return new Set((bundle?.polls ?? []).map((p) => Number(p.surveyID)));
}

export function isFavourite(
  bundle: AllFavouritesBundle | undefined,
  kind: FavouriteKind,
  id: number,
): boolean {
  if (!bundle) return false;
  if (kind === "figure") return figureIds(bundle).has(id);
  if (kind === "consultation") return consultationIds(bundle).has(id);
  return pollIds(bundle).has(id);
}

async function addFavourite(kind: FavouriteKind, id: number) {
  const userID = requireUserId();
  if (kind === "figure") {
    await postUserForm(apiRoutes.user.addFavouritePublicFigure, {
      pfID: String(id),
      userID,
    });
    return;
  }
  await postUserForm(apiRoutes.user.addFavouriteBallot, {
    ballotID: String(id),
    userID,
  });
}

async function removeFavourite(kind: FavouriteKind, id: number) {
  const userID = requireUserId();
  if (kind === "figure") {
    await postUserForm(apiRoutes.user.removeFavouritePublicFigure, {
      pfID: String(id),
      userID,
    });
    return;
  }
  await postUserForm(apiRoutes.user.removeFavouriteBallot, {
    ballotID: String(id),
    userID,
  });
}

export function useToggleFavourite() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      kind,
      id,
      favourited,
    }: {
      kind: FavouriteKind;
      id: number;
      favourited: boolean;
    }) => {
      if (favourited) {
        await removeFavourite(kind, id);
      } else {
        await addFavourite(kind, id);
      }
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: FAVOURITES_QUERY_KEY });
    },
  });
}
