import { hydrateAppLanguage } from "./i18n/config";
import { NavigationContainer } from "@react-navigation/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as NavigationBar from "expo-navigation-bar";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppAlertProvider } from "./components/modals/AppAlertProvider";
import { applyDefaultTypography } from "./constants/fonts";
import { useAppFonts } from "./hooks/useAppFonts";
import { AppNavigator } from "./navigation/AppNavigator";
import { appLinking } from "./navigation/linking";
import { navigationRef } from "./navigation/navigationRef";
import { flushPendingPoliticianPaymentReturn } from "./services/politicianPaymentReturn";
import { flushPendingPoliticianPremiumReturn } from "./services/politicianPremiumReturn";
import { PoliticianPaymentReturnHandler } from "./components/politician/PoliticianPaymentReturnHandler";
import { PoliticianPremiumReturnHandler } from "./components/politician/PoliticianPremiumReturnHandler";
import { SplashScreen } from "./screens/splash/SplashScreen";
import {
  loadCitizenSessionJson,
  migrateCitizenSessionFromSecureStore,
} from "./services/storageService";
import { useAuthStore } from "./store/authStore";
import { parsePersistedCitizenAuth } from "./utils/helpers";
import { configurePushNotifications } from "./utils/configurePushNotifications";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1 },
    mutations: { retry: 0 },
  },
});

/** Opaque Android system nav: white background, laid out below content (not over it). */
async function configureAndroidNavigationBar() {
  if (Platform.OS !== "android") return;
  try {
    NavigationBar.setStyle("dark");
    await NavigationBar.setButtonStyleAsync("dark");
    // Prefer relative so the system bar is not a transparent overlay on app chrome.
    await NavigationBar.setPositionAsync("relative");
    await NavigationBar.setBackgroundColorAsync("#FFFFFF");
  } catch {
    try {
      await NavigationBar.setBackgroundColorAsync("#FFFFFF");
    } catch {
      // Edge-to-edge builds may ignore some APIs; tab bar still paints opaque white.
    }
  }
}

function AuthBootstrap({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await hydrateAppLanguage();
      await configureAndroidNavigationBar();
      await configurePushNotifications();
      await migrateCitizenSessionFromSecureStore();
      if (cancelled) return;
      const json = await loadCitizenSessionJson();
      if (json) {
        const persisted = parsePersistedCitizenAuth(json);
        if (persisted) {
          useAuthStore
            .getState()
            .setSession(persisted.session, {
              needsProfile: persisted.needsProfileComplete,
            });
        }
      }
      if (!cancelled) {
        useAuthStore.getState().setHydrated(true);
        setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!ready) {
    return <SplashScreen />;
  }

  return children;
}

export default function App() {
  const [fontsLoaded, fontError] = useAppFonts();
  const typographyApplied = useRef(false);

  useEffect(() => {
    if (fontsLoaded && !typographyApplied.current) {
      applyDefaultTypography();
      typographyApplied.current = true;
    }
  }, [fontsLoaded]);

  if (fontError) {
    console.warn("[fonts] IBM Plex Sans failed to load", fontError);
  }

  if (!fontsLoaded && !fontError) {
    return <SplashScreen />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthBootstrap>
            <NavigationContainer
              ref={navigationRef}
              linking={appLinking}
              onReady={() => {
                flushPendingPoliticianPaymentReturn();
                flushPendingPoliticianPremiumReturn();
              }}
            >
              <PoliticianPaymentReturnHandler />
              <PoliticianPremiumReturnHandler />
              <AppNavigator />
            </NavigationContainer>
          </AuthBootstrap>
        </QueryClientProvider>
        <AppAlertProvider />
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
