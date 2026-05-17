import { hydrateAppLanguage } from "./i18n/config";
import { NavigationContainer } from "@react-navigation/native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState, type ReactNode } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppNavigator } from "./navigation/AppNavigator";
import { navigationRef } from "./navigation/navigationRef";
import { SplashScreen } from "./screens/splash/SplashScreen";
import {
  loadCitizenSessionJson,
  migrateCitizenSessionFromSecureStore,
} from "./services/storageService";
import { useAuthStore } from "./store/authStore";
import { parseCitizenSessionJson } from "./utils/helpers";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1 },
    mutations: { retry: 0 },
  },
});

function AuthBootstrap({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await hydrateAppLanguage();
      await migrateCitizenSessionFromSecureStore();
      if (cancelled) return;
      const json = await loadCitizenSessionJson();
      if (json) {
        const session = parseCitizenSessionJson(json);
        if (session) {
          useAuthStore.getState().setSession(session);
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
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthBootstrap>
            <NavigationContainer ref={navigationRef}>
              <AppNavigator />
            </NavigationContainer>
          </AuthBootstrap>
        </QueryClientProvider>
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
