import AsyncStorage from "@react-native-async-storage/async-storage";

import type {
  PoliticianApplicationStatus,
  StoredPoliticianRequest,
} from "../types/politician";

const KEY_REQUESTS = "agora_politician_requests";
const KEY_TOKEN = "agora_politician_token";
const KEY_TOKEN_EMAIL = "agora_politician_token_email";

export type PoliticianRequestOwner = {
  citizenEmail?: string | null;
  citizenUserId?: string | null;
  politicianEmail?: string | null;
};

export function isOwnPoliticianRequest(
  request: StoredPoliticianRequest,
  owner: PoliticianRequestOwner,
): boolean {
  const email = request.email?.trim().toLowerCase();
  const citizenEmail = owner.citizenEmail?.trim().toLowerCase();
  const politicianEmail = owner.politicianEmail?.trim().toLowerCase();

  if (citizenEmail && email === citizenEmail) return true;
  if (politicianEmail && email === politicianEmail) return true;
  if (
    owner.citizenUserId &&
    request.linkedUserId != null &&
    String(request.linkedUserId) === String(owner.citizenUserId)
  ) {
    return true;
  }
  return false;
}

export function filterOwnPoliticianRequests(
  list: StoredPoliticianRequest[],
  owner: PoliticianRequestOwner,
): StoredPoliticianRequest[] {
  return list.filter((r) => isOwnPoliticianRequest(r, owner));
}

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
  owner?: PoliticianRequestOwner,
): Promise<StoredPoliticianRequest[]> {
  const list = await loadPoliticianRequests();
  const idx = list.findIndex((r) => r.id === request.id || r.email === request.email);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...request };
  } else {
    list.unshift(request);
  }
  const kept = owner ? filterOwnPoliticianRequests(list, owner) : list;
  await savePoliticianRequests(kept);
  return kept;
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
    linkedUserId: app.linkedUserId ?? null,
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
