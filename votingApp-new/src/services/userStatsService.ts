import { apiClient } from "./apiClient";
import { apiRoutes } from "../constants/apiRoutes";

export type UserDbStats = {
  qCount_city: number;
  qCount_all: number;
  dailyVotes: number;
  pfCount: number;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

/**
 * Flutter `CategoriesScreen.fetchAndSetCounts` — `POST /user/getDBstats`
 * with `cityID` (Bearer token via `apiClient`).
 */
export async function fetchUserDbStats(cityId: string): Promise<UserDbStats> {
  const body = new URLSearchParams();
  body.set("cityID", cityId);

  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.user.getDbStats,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );

  if (!isRecord(data)) {
    throw new Error("Risposta non valida dal server.");
  }
  if (data.error != null) {
    throw new Error(
      typeof data.error === "string" ? data.error : JSON.stringify(data.error),
    );
  }
  if (status < 200 || status >= 300) {
    throw new Error(`Errore HTTP ${status}`);
  }

  const n = (v: unknown) =>
    typeof v === "number" && Number.isFinite(v) ? v : Number(v);

  return {
    qCount_city: n(data.qCount_city),
    qCount_all: n(data.qCount_all),
    dailyVotes: n(data.dailyVotes),
    pfCount: n(data.pfCount),
  };
}
