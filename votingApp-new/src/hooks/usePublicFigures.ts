import { useQuery } from "@tanstack/react-query";

import { fetchPublicFigures } from "../services/publicFigureService";
import { useAuthStore } from "../store/authStore";

export function usePublicFiguresQuery() {
  const token = useAuthStore((s) => s.session?.token);
  const userId = useAuthStore((s) => s.session?.userId);

  return useQuery({
    queryKey: ["publicFigures", userId ?? ""],
    queryFn: fetchPublicFigures,
    enabled: Boolean(token && userId),
    staleTime: 30_000,
  });
}
