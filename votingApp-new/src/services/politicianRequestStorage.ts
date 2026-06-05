import AsyncStorage from "@react-native-async-storage/async-storage";

import type {
  PoliticianApplicationStatus,
  StoredPoliticianRequest,
} from "../types/politician";

const KEY_REQUESTS = "agora_politician_requests";
const KEY_TOKEN = "agora_politician_token";
const KEY_TOKEN_EMAIL = "agora_politician_token_email";

export async function loadPoliticianRequests(): Promise<StoredPoliticianRequest[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY_REQUESTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredPoliticianRequest[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function savePoliticianRequests(
  requests: StoredPoliticianRequest[],
): Promise<void> {
  await AsyncStorage.setItem(KEY_REQUESTS, JSON.stringify(requests));
}

export async function upsertPoliticianRequest(
  request: StoredPoliticianRequest,
): Promise<StoredPoliticianRequest[]> {
  const list = await loadPoliticianRequests();
  const idx = list.findIndex((r) => r.id === request.id || r.email === request.email);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...request };
  } else {
    list.unshift(request);
  }
  await savePoliticianRequests(list);
  return list;
}

export function applicationToStored(
  app: PoliticianApplicationStatus,
): StoredPoliticianRequest {
  return {
    id: app.id,
    fullName: app.fullName,
    email: app.email,
    role: app.role,
    organization: app.organization,
    territoryType: app.territoryType,
    territoryLabel: app.territoryLabel,
    officialSourceUrl: app.officialSourceUrl ?? null,
    status: app.status,
    paymentStatus: app.paymentStatus,
    submittedAt: app.submittedAt ?? new Date().toISOString(),
    decisionAt: app.decisionAt ?? null,
    slaDueAt: app.slaDueAt ?? null,
    figureId: app.figureId ?? null,
  };
}

export async function savePoliticianToken(
  token: string,
  email: string,
): Promise<void> {
  await AsyncStorage.multiSet([
    [KEY_TOKEN, token],
    [KEY_TOKEN_EMAIL, email.trim().toLowerCase()],
  ]);
}

export async function loadPoliticianToken(): Promise<{
  token: string;
  email: string;
} | null> {
  const [[, token], [, email]] = await AsyncStorage.multiGet([
    KEY_TOKEN,
    KEY_TOKEN_EMAIL,
  ]);
  if (!token || !email) return null;
  return { token, email };
}

export async function clearPoliticianToken(): Promise<void> {
  await AsyncStorage.multiRemove([KEY_TOKEN, KEY_TOKEN_EMAIL]);
}
