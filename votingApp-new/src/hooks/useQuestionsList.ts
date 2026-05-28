import { useQuery } from "@tanstack/react-query";

import {
  fetchQuestionsByCity,
  fetchQuestionsInCityCount,
} from "../services/questionService";
import { useAuthStore } from "../store/authStore";

/** Active consultations for the signed-in user’s `cityID` (`POST /user/getQuestionByCity`). */
export function useQuestionsByCityQuery() {
  const token = useAuthStore((s) => s.session?.token);
  const cityId = useAuthStore((s) => s.session?.cId ?? "");

  return useQuery({
    queryKey: ["questions", "byCity", cityId],
    queryFn: () => fetchQuestionsByCity(cityId),
    enabled: Boolean(token && cityId.trim()),
    staleTime: 30_000,
  });
}

/** Index of consultation counts per city (`POST /user/questionsInCityCount`, empty body). */
export function useQuestionsCityCountQuery() {
  const token = useAuthStore((s) => s.session?.token);

  return useQuery({
    queryKey: ["questions", "cityCounts"],
    queryFn: fetchQuestionsInCityCount,
    enabled: Boolean(token),
    staleTime: 60_000,
  });
}
