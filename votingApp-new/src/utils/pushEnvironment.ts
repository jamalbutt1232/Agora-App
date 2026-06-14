import Constants from "expo-constants";
import { Platform } from "react-native";

/** Expo Go on Android (SDK 53+) cannot register remote push tokens. */
export function isExpoGo(): boolean {
  return Constants.appOwnership === "expo";
}

export function isRemotePushSupported(): boolean {
  if (Platform.OS === "web") return false;
  if (Platform.OS === "android" && isExpoGo()) return false;
  return true;
}
