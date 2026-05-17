import type { CitizenSession } from "../services/authService";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export function parseCitizenSessionJson(raw: string): CitizenSession | null {
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data)) return null;
    if (typeof data.token !== "string") return null;
    return {
      token: data.token,
      cId: String(data.cId ?? ""),
      uName: String(data.uName ?? ""),
      prem: String(data.prem ?? ""),
      age: String(data.age ?? ""),
      email: String(data.email ?? ""),
      gender: String(data.gender ?? ""),
      userId: String(data.userId ?? ""),
    };
  } catch {
    return null;
  }
}
