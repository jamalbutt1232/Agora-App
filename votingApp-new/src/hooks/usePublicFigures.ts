import { useQuery } from "@tanstack/react-query";

import { fetchPublicFigures } from "../services/publicFigureService";
import { useAuthStore } from "../store/authStore";

export function usePublicFiguresQuery() {
  const token = useAuthStore((s) => s.session?.token);

  return useQuery({
    queryKey: ["publicFigures"],
    queryFn: fetchPublicFigures,
    enabled: Boolean(token),
    staleTime: 30_000,
  });
}
