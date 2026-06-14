import { apiRoutes } from "../constants/apiRoutes";
import { apiClient } from "./apiClient";
import { getAuthToken } from "../store/authStore";

export type NotificationPreferences = {
  pushEnabled: boolean;
  consultationAlerts: boolean;
  voteRenewalReminders: boolean;
  resultsAlerts: boolean;
  notificationsConsent?: boolean;
};

export type PrivacyPreferences = {
  notificationsConsent: boolean;
  optOutStats: boolean;
};

function authForm(body: Record<string, string>, token: string) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(body)) {
    params.set(k, v);
  }
  return apiClient.post(apiRoutes.user.notificationPreferences, params.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    validateStatus: () => true,
  });
}

export async function registerPushToken(
  expoPushToken: string,
  platform: string,
): Promise<void> {
  const token = getAuthToken();
  if (!token) return;
  const params = new URLSearchParams();
  params.set("expoPushToken", expoPushToken);
  params.set("platform", platform);
  await apiClient.post(apiRoutes.user.registerPushToken, params.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    validateStatus: () => true,
  });
}

export async function fetchNotificationPreferences(): Promise<NotificationPreferences> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not signed in");
  }
  const { data, status } = await authForm({}, token);
  if (status >= 400) {
    throw new Error(typeof data === "object" && data && "error" in data ? String((data as { error: string }).error) : "Failed to load preferences");
  }
  return data as NotificationPreferences;
}

export async function updateNotificationPreferences(
  prefs: Partial<NotificationPreferences>,
): Promise<NotificationPreferences> {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");
  const body: Record<string, string> = {};
  for (const [k, v] of Object.entries(prefs)) {
    if (v != null) body[k] = v ? "1" : "0";
  }
  const { data, status } = await authForm(body, token);
  if (status >= 400) {
    throw new Error(typeof data === "object" && data && "error" in data ? String((data as { error: string }).error) : "Failed to update preferences");
  }
  return data as NotificationPreferences;
}

export async function fetchExpiringVotes(): Promise<
  Array<{ figureID: number; PFname: string; renewBy?: string }>
> {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");
  const params = new URLSearchParams();
  const { data, status } = await apiClient.post(apiRoutes.user.expiringVotes, params.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    validateStatus: () => true,
  });
  if (status >= 400) {
    throw new Error("Failed to load expiring votes");
  }
  return Array.isArray(data) ? data : [];
}
