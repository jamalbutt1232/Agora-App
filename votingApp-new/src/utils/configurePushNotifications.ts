/**
 * Configure Expo notification presentation + Android default channel once at app start.
 * Does not request permissions (that happens after login).
 */
import { Platform } from "react-native";

let configured = false;

export async function configurePushNotifications(): Promise<void> {
  if (configured) return;
  configured = true;

  try {
    const Notifications = await import("expo-notifications");
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Agora",
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#7134B0",
      });
    }
  } catch {
    // Native module unavailable (web / tests) — ignore.
  }
}

export function resetPushNotificationConfigForTests(): void {
  configured = false;
}
