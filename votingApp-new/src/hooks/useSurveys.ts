import { useQuery } from "@tanstack/react-query";

import { fetchSurveys } from "../services/surveyService";
import { useAuthStore } from "../store/authStore";

export function useSurveysQuery() {
  const token = useAuthStore((s) => s.session?.token);

  return useQuery({
    queryKey: ["surveys"],
    queryFn: fetchSurveys,
    enabled: Boolean(token),
    staleTime: 30_000,
  });
}
