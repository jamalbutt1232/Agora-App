import AsyncStorage from "@react-native-async-storage/async-storage";

import type {
  PoliticianApplicationStatus,
  StoredPoliticianRequest,
} from "../types/politician";

/** Per-citizen cache — prevents cross-account leakage on shared devices. */
const KEY_REQUESTS_PREFIX = "agora_politician_requests:v1:";
const KEY_TOKEN_PREFIX = "agora_politician_token:v1:";
const KEY_TOKEN_EMAIL_PREFIX = "agora_politician_token_email:v1:";

/** Legacy keys (pre user-scoping) — migrated then removed. */
const LEGACY_KEY_REQUESTS = "agora_politician_requests";
const LEGACY_KEY_TOKEN = "agora_politician_token";
const LEGACY_KEY_TOKEN_EMAIL = "agora_politician_token_email";

export type PoliticianRequestOwner = {
  citizenUserId?: string | null;
  politicianEmail?: string | null;
};

function requireUserId(citizenUserId: string | null | undefined): string {
  const id = citizenUserId?.trim();
  if (!id) {
    throw new Error("Citizen user id required for politician request storage");
  }
  return id;
}

function requestsKey(citizenUserId: string): string {
  return `${KEY_REQUESTS_PREFIX}${citizenUserId}`;
}

function tokenKey(citizenUserId: string): string {
  return `${KEY_TOKEN_PREFIX}${citizenUserId}`;
}

function tokenEmailKey(citizenUserId: string): string {
  return `${KEY_TOKEN_EMAIL_PREFIX}${citizenUserId}`;
}

/** True when this row belongs to the logged-in citizen (linkedUserId is authoritative). */
export function isOwnPoliticianRequest(
  request: StoredPoliticianRequest,
  owner: PoliticianRequestOwner,
): boolean {
  if (!owner.citizenUserId) return false;

  if (request.linkedUserId != null) {
    return String(request.linkedUserId) === String(owner.citizenUserId);
  }

  // Local fallback right after submit, before API returns linkedUserId.
  const politicianEmail = owner.politicianEmail?.trim().toLowerCase();
  const email = request.email?.trim().toLowerCase();
  return Boolean(politicianEmail && email && email === politicianEmail);
}

export function filterOwnPoliticianRequests(
  list: StoredPoliticianRequest[],
  owner: PoliticianRequestOwner,
): StoredPoliticianRequest[] {
  return list.filter((r) => isOwnPoliticianRequest(r, owner));
}

async function migrateLegacyStorage(citizenUserId: string): Promise<void> {
  const owner: PoliticianRequestOwner = { citizenUserId };
  const scopedKey = requestsKey(citizenUserId);
  const existing = await AsyncStorage.getItem(scopedKey);
  if (existing) return;

  const legacyRaw = await AsyncStorage.getItem(LEGACY_KEY_REQUESTS);
  if (legacyRaw) {
    try {
      const parsed = JSON.parse(legacyRaw) as StoredPoliticianRequest[];
      const mine = Array.isArray(parsed)
        ? filterOwnPoliticianRequests(parsed, owner)
        : [];
      if (mine.length > 0) {
        await AsyncStorage.setItem(scopedKey, JSON.stringify(mine));
      }
    } catch {
      /* ignore corrupt legacy cache */
    }
  }

  const [[, legacyToken], [, legacyEmail]] = await AsyncStorage.multiGet([
    LEGACY_KEY_TOKEN,
    LEGACY_KEY_TOKEN_EMAIL,
  ]);
  if (legacyToken && legacyEmail) {
    await AsyncStorage.multiSet([
      [tokenKey(citizenUserId), legacyToken],
      [tokenEmailKey(citizenUserId), legacyEmail.trim().toLowerCase()],
    ]);
  }

  await AsyncStorage.multiRemove([
    LEGACY_KEY_REQUESTS,
    LEGACY_KEY_TOKEN,
    LEGACY_KEY_TOKEN_EMAIL,
  ]);
}

export async function loadPoliticianRequests(
  citizenUserId: string,
): Promise<StoredPoliticianRequest[]> {
  const userId = requireUserId(citizenUserId);
  await migrateLegacyStorage(userId);
  try {
    const raw = await AsyncStorage.getItem(requestsKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredPoliticianRequest[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function savePoliticianRequests(
  citizenUserId: string,
  requests: StoredPoliticianRequest[],
): Promise<void> {
  const userId = requireUserId(citizenUserId);
  await AsyncStorage.setItem(requestsKey(userId), JSON.stringify(requests));
}

export async function upsertPoliticianRequest(
  citizenUserId: string,
  request: StoredPoliticianRequest,
  owner?: PoliticianRequestOwner,
): Promise<StoredPoliticianRequest[]> {
  const userId = requireUserId(citizenUserId);
  const list = await loadPoliticianRequests(userId);
  const idx = list.findIndex((r) => r.id === request.id || r.email === request.email);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...request };
  } else {
    list.unshift(request);
  }
  const scopeOwner = owner ?? { citizenUserId: userId };
  const kept = filterOwnPoliticianRequests(list, scopeOwner);
  await savePoliticianRequests(userId, kept);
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
  citizenUserId: string,
  token: string,
  email: string,
): Promise<void> {
  const userId = requireUserId(citizenUserId);
  await AsyncStorage.multiSet([
    [tokenKey(userId), token],
    [tokenEmailKey(userId), email.trim().toLowerCase()],
  ]);
}

export async function loadPoliticianToken(
  citizenUserId: string,
): Promise<{ token: string; email: string } | null> {
  const userId = requireUserId(citizenUserId);
  await migrateLegacyStorage(userId);
  const [[, token], [, email]] = await AsyncStorage.multiGet([
    tokenKey(userId),
    tokenEmailKey(userId),
  ]);
  if (!token || !email) return null;
  return { token, email };
}

export async function clearPoliticianRequestCache(
  citizenUserId: string,
): Promise<void> {
  const userId = requireUserId(citizenUserId);
  await AsyncStorage.multiRemove([
    requestsKey(userId),
    tokenKey(userId),
    tokenEmailKey(userId),
  ]);
}
