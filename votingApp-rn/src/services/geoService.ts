import { apiClient } from "./apiClient";
import { apiRoutes } from "../constants/apiRoutes";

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

/** `POST /auth/provinces` — empty body. */
export async function fetchProvinces(): Promise<ProvinceRow[]> {
  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.provinces,
    "",
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );
  if (status !== 200) {
    if (isRecord(data) && typeof data.error === "string") {
      throw new Error(data.error);
    }
    throw new Error(`provinces failed (${status})`);
  }
  if (!Array.isArray(data)) {
    throw new Error("Unexpected response for provinces");
  }
  return (data as Record<string, unknown>[]).map((row) =>
    normProvince(row as Record<string, unknown>),
  );
}

/** `POST /auth/cities` — `provinceID`. */
export async function fetchCitiesForProvince(
  provinceID: string,
): Promise<CityRow[]> {
  const body = new URLSearchParams();
  body.set("provinceID", provinceID.trim());

  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.cities,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );
  if (status !== 200) {
    if (isRecord(data) && typeof data.error === "string") {
      throw new Error(data.error);
    }
    throw new Error(`cities failed (${status})`);
  }
  if (!Array.isArray(data)) {
    throw new Error("Unexpected response for cities");
  }
  return (data as Record<string, unknown>[]).map((row) =>
    normCity(row as Record<string, unknown>),
  );
}

/** `POST /auth/cityById` — `cityID`. */
export async function fetchCityById(cityID: string): Promise<CityDetailRow> {
  const body = new URLSearchParams();
  body.set("cityID", cityID.trim());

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
  if (status !== 200) {
    if (isRecord(data) && typeof data.error === "string") {
      throw new Error(data.error);
    }
    throw new Error(`cityById failed (${status})`);
  }
  if (!isRecord(data)) {
    throw new Error("Unexpected response for cityById");
  }
  return normCityDetail(data as Record<string, unknown>);
}
