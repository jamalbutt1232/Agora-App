import { useQuery } from "@tanstack/react-query";

import { fetchUserDbStats } from "../services/userStatsService";
import { useAuthStore } from "../store/authStore";

export function useHomeDbStats() {
  const token = useAuthStore((s) => s.session?.token);
  const cityId = useAuthStore((s) => s.session?.cId ?? "");

  return useQuery({
    queryKey: ["homeDbStats", cityId],
    queryFn: () => fetchUserDbStats(cityId),
    enabled: Boolean(token),
    staleTime: 60_000,
  });
}
