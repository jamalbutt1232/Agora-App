/**
 * Register Expo push token after login when the user has granted permission.
 * Skips token registration in Expo Go on Android (SDK 53+) where remote push is unavailable.
 */
import { Platform } from "react-native";
import Constants from "expo-constants";

import { registerPushToken } from "../services/notificationService";
import { isExpoGo, isRemotePushSupported } from "../utils/pushEnvironment";

let registrationAttempted = false;

export type NotificationPermissionResult = {
  granted: boolean;
  canRegisterToken: boolean;
  expoGoLimited: boolean;
};

export async function requestNotificationPermission(): Promise<NotificationPermissionResult> {
  const expoGoLimited = Platform.OS === "android" && isExpoGo();

  if (expoGoLimited) {
    return { granted: false, canRegisterToken: false, expoGoLimited: true };
  }

  try {
    const Device = await import("expo-device");
    if (!Device.isDevice) {
      return { granted: false, canRegisterToken: false, expoGoLimited };
    }

    const Notifications = await import("expo-notifications");
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return {
      granted: finalStatus === "granted",
      canRegisterToken: finalStatus === "granted" && isRemotePushSupported(),
      expoGoLimited,
    };
  } catch {
    return { granted: false, canRegisterToken: false, expoGoLimited };
  }
}

export async function registerPushNotificationsAfterLogin(options?: {
  force?: boolean;
}): Promise<void> {
  if (registrationAttempted && !options?.force) return;
  registrationAttempted = true;

  try {
    const permission = await requestNotificationPermission();
    if (!permission.granted || !permission.canRegisterToken) {
      return;
    }

    const Notifications = await import("expo-notifications");
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    const tokenData = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
    );
    const token = tokenData.data?.trim();
    if (!token) return;

    await registerPushToken(token, Platform.OS);
  } catch {
    // Permission denied, Expo Go, or missing native module — app continues normally.
  }
}

export function resetPushRegistrationForTests(): void {
  registrationAttempted = false;
}

/** Reset push registration gate after logout so the next user can register. */
export function resetPushRegistration(): void {
  registrationAttempted = false;
}
