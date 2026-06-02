import { apiClient } from "./apiClient";
import { apiRoutes } from "../constants/apiRoutes";
import bundledProvinces from "../../assets/data/provinces.json";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

/** Normalized row for pickers (IDs as strings for Picker / keys). */
export type ProvinceRow = {
  provinceID: string;
  name: string;
};

export type CityRow = {
  cityID: string;
  provinceID: string;
  name: string;
};

export type CityDetailRow = CityRow & {
  provinceName: string;
};

/** Same seed as `sql/seed_cities.sql` — used only when geo API is unavailable. */
const localProvinces = bundledProvinces as ProvinceRow[];

let localCitiesPromise: Promise<CityRow[]> | null = null;

async function loadLocalCities(): Promise<CityRow[]> {
  if (!localCitiesPromise) {
    localCitiesPromise = import("../../assets/data/cities.json").then(
      (mod) => (mod.default ?? mod) as CityRow[],
    );
  }
  return localCitiesPromise;
}

function normProvince(r: Record<string, unknown>): ProvinceRow {
  return {
    provinceID: String(r.provinceID ?? ""),
    name: String(r.name ?? ""),
  };
}

function normCity(r: Record<string, unknown>): CityRow {
  return {
    cityID: String(r.cityID ?? ""),
    provinceID: String(r.provinceID ?? ""),
    name: String(r.name ?? ""),
  };
}

function normCityDetail(r: Record<string, unknown>): CityDetailRow {
  return {
    ...normCity(r),
    provinceName: String(r.provinceName ?? ""),
  };
}

/** `POST /auth/provinces` — empty body; falls back to bundled seed if API fails. */
export async function fetchProvinces(): Promise<ProvinceRow[]> {
  try {
    const { data, status } = await apiClient.post<unknown>(
      apiRoutes.auth.provinces,
      "",
      {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        validateStatus: () => true,
      },
    );
    if (status === 200 && Array.isArray(data)) {
      return (data as Record<string, unknown>[]).map((row) =>
        normProvince(row as Record<string, unknown>),
      );
    }
  } catch {
    /* network / timeout — use bundled list below */
  }
  return localProvinces;
}

/** `POST /auth/cities` — `provinceID`; falls back to bundled seed if API fails. */
export async function fetchCitiesForProvince(
  provinceID: string,
): Promise<CityRow[]> {
  const pid = provinceID.trim();
  const body = new URLSearchParams();
  body.set("provinceID", pid);

  try {
    const { data, status } = await apiClient.post<unknown>(
      apiRoutes.auth.cities,
      body.toString(),
      {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        validateStatus: () => true,
      },
    );
    if (status === 200 && Array.isArray(data)) {
      return (data as Record<string, unknown>[]).map((row) =>
        normCity(row as Record<string, unknown>),
      );
    }
  } catch {
    /* network / timeout — use bundled list below */
  }

  const cities = await loadLocalCities();
  return cities
    .filter((c) => c.provinceID === pid)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, "it"));
}

/** `POST /auth/cityById` — `cityID`; falls back to bundled seed if API fails. */
export async function fetchCityById(cityID: string): Promise<CityDetailRow> {
  const cid = cityID.trim();
  const body = new URLSearchParams();
  body.set("cityID", cid);

  try {
    const { data, status } = await apiClient.post<unknown>(
      apiRoutes.auth.cityById,
      body.toString(),
      {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        validateStatus: () => true,
      },
    );
    if (status === 404) {
      throw new Error("city not found");
    }
    if (status === 200 && isRecord(data)) {
      return normCityDetail(data as Record<string, unknown>);
    }
  } catch (e) {
    if (e instanceof Error && e.message === "city not found") {
      throw e;
    }
    /* network / timeout — resolve from bundled data below */
  }

  const cities = await loadLocalCities();
  const city = cities.find((c) => c.cityID === cid);
  if (!city) {
    throw new Error("city not found");
  }
  const province =
    localProvinces.find((p) => p.provinceID === city.provinceID)?.name ?? "";
  return { ...city, provinceName: province };
}
