import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { useAuthStore } from "../store/authStore";
import { AuthNavigator } from "./AuthNavigator";
import { HomeStackNavigator } from "./HomeStackNavigator";
import type { RootStackParamList } from "./types";

const Stack = createNativeStackNavigator<RootStackParamList>();

export function AppNavigator() {
  const session = useAuthStore((s) => s.session);
  const needsProfileComplete = useAuthStore((s) => s.needsProfileComplete);
  const showMain = Boolean(session) && !needsProfileComplete;

  return (
    <Stack.Navigator
      key={showMain ? "main" : "auth"}
      screenOptions={{ headerShown: false }}
    >
      {showMain ? (
        <Stack.Screen name="Main" component={HomeStackNavigator} />
      ) : (
        <Stack.Screen name="Auth" component={AuthNavigator} />
      )}
    </Stack.Navigator>
  );
}
