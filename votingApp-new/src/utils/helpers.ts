import type { CitizenSession } from "../services/authService";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export function parseCitizenSessionJson(raw: string): CitizenSession | null {
  const parsed = parsePersistedCitizenAuth(raw);
  return parsed?.session ?? null;
}

export function parsePersistedCitizenAuth(
  raw: string,
): { session: CitizenSession; needsProfileComplete: boolean } | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data)) return null;
    if (typeof data.token !== "string") return null;
    const picRaw = data.picture;
    const pic =
      typeof picRaw === "string" && picRaw.trim() ? picRaw.trim() : null;
    const session: CitizenSession = {
      token: data.token,
      cId: String(data.cId ?? data.cityID ?? ""),
      uName: String(data.uName ?? ""),
      prem: String(data.prem ?? data.premiumUser ?? ""),
      age: String(data.age ?? ""),
      email: String(data.email ?? ""),
      gender: String(data.gender ?? ""),
      userId: String(data.userId ?? data.userID ?? ""),
      picture: pic,
    };
    return {
      session,
      needsProfileComplete: Boolean(data.needsProfileComplete),
    };
  } catch {
    return null;
  }
}

export function citizenAuthToStorageJson(
  session: CitizenSession,
  needsProfileComplete: boolean,
): string {
  return JSON.stringify({ ...session, needsProfileComplete });
}
