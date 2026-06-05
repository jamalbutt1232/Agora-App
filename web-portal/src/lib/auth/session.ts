const ADMIN_TOKEN_KEY = "agora_admin_token";
const ADMIN_NAME_KEY = "agora_admin_name";
const POLITICIAN_TOKEN_KEY = "agora_politician_token";
const POLITICIAN_SESSION_KEY = "agora_politician_session";

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminSession(token: string, uName: string) {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  localStorage.setItem(ADMIN_NAME_KEY, uName);
}

export function clearAdminSession() {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_NAME_KEY);
}

export function getAdminName(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ADMIN_NAME_KEY);
}

export function getPoliticianToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(POLITICIAN_TOKEN_KEY);
}

export function setPoliticianSession(token: string, sessionJson: string) {
  localStorage.setItem(POLITICIAN_TOKEN_KEY, token);
  localStorage.setItem(POLITICIAN_SESSION_KEY, sessionJson);
}

export function getPoliticianSessionJson(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(POLITICIAN_SESSION_KEY);
}

export function clearPoliticianSession() {
  localStorage.removeItem(POLITICIAN_TOKEN_KEY);
  localStorage.removeItem(POLITICIAN_SESSION_KEY);
}
