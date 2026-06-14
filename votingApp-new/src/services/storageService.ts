import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

/** Same keys as Flutter `SharedPreferences` for parity. */
const KEY_USER_DATA = "userData";
const KEY_USER_DATA_REMEMBER = "userDataRember";

/**
 * Copy legacy `expo-secure-store` session keys into AsyncStorage when AsyncStorage is empty.
 * Safe on every cold start.
 */
export async function migrateCitizenSessionFromSecureStore(): Promise<void> {
  // SecureStore is native-only; web has no legacy secure-store keys to migrate.
  if (Platform.OS === "web") {
    return;
  }
  try {
    const currentUserData = await AsyncStorage.getItem(KEY_USER_DATA);

    if (!currentUserData) {
      const legacy = await SecureStore.getItemAsync(KEY_USER_DATA);
      if (legacy) {
        await AsyncStorage.setItem(KEY_USER_DATA, legacy);
      }
    }

    const currentRememberData = await AsyncStorage.getItem(
      KEY_USER_DATA_REMEMBER
    );

    if (!currentRememberData) {
      const legacy = await SecureStore.getItemAsync(KEY_USER_DATA_REMEMBER);
      if (legacy) {
        await AsyncStorage.setItem(KEY_USER_DATA_REMEMBER, legacy);
      }
    }
  } catch (error) {
    console.log("Session migration failed:", error);
  }
}

export async function saveCitizenSessionJson(
  json: string,
  remember: boolean
): Promise<void> {
  await AsyncStorage.setItem(KEY_USER_DATA, json);
  await AsyncStorage.removeItem(KEY_USER_DATA_REMEMBER);

  if (remember) {
    await AsyncStorage.setItem(KEY_USER_DATA_REMEMBER, json);
  }
}

export async function loadCitizenSessionJson(): Promise<string | null> {
  return await AsyncStorage.getItem(KEY_USER_DATA);
}

export async function loadRememberedCitizenSessionJson(): Promise<string | null> {
  return await AsyncStorage.getItem(KEY_USER_DATA_REMEMBER);
}

export async function clearRememberedCitizenSession(): Promise<void> {
  await AsyncStorage.removeItem(KEY_USER_DATA_REMEMBER);
}

/** Clears active session (`userData`) — parity with Flutter `Auth.logout`. */
export async function clearCitizenSession(): Promise<void> {
  await AsyncStorage.removeItem(KEY_USER_DATA);
}

/** Clears active + remember-me sessions (e.g. account deletion). */
export async function clearAllCitizenSessions(): Promise<void> {
  await AsyncStorage.multiRemove([KEY_USER_DATA, KEY_USER_DATA_REMEMBER]);
  if (Platform.OS !== "web") {
    try {
      await SecureStore.deleteItemAsync(KEY_USER_DATA);
      await SecureStore.deleteItemAsync(KEY_USER_DATA_REMEMBER);
    } catch {
      // Legacy secure-store keys may be absent.
    }
  }
}