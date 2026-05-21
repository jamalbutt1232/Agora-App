import { useQuery } from "@tanstack/react-query";

import {
  fetchCitiesForProvince,
  fetchCityById,
  fetchProvinces,
} from "../services/geoService";

const DAY = 86_400_000;

/** All provinces from `POST /auth/provinces`. */
export function useProvincesQuery() {
  return useQuery({
    queryKey: ["geo", "provinces"],
    queryFn: fetchProvinces,
    staleTime: DAY,
  });
}

/** Cities in one province from `POST /auth/cities`. */
export function useCitiesForProvinceQuery(provinceID: string) {
  const pid = provinceID.trim();
  return useQuery({
    queryKey: ["geo", "cities", pid],
    queryFn: () => fetchCitiesForProvince(pid),
    enabled: Boolean(pid),
    staleTime: DAY,
  });
}

/** Single city + province names from `POST /auth/cityById` (profile labels). */
export function useCityDetailQuery(cityID: string, enabled = true) {
  const cid = cityID.trim();
  return useQuery({
    queryKey: ["geo", "city", cid],
    queryFn: () => fetchCityById(cid),
    enabled: enabled && Boolean(cid),
    staleTime: DAY,
  });
}
