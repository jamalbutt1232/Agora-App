import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { ForgotPasswordScreen } from "../screens/auth/ForgotPasswordScreen";
import { LoginScreen } from "../screens/auth/LoginScreen";
import { ResetPasswordScreen } from "../screens/auth/ResetPasswordScreen";
import { SignupScreen } from "../screens/auth/SignupScreen";
import { VerifyCodeScreen } from "../screens/auth/VerifyCodeScreen";
import { OnboardingScreen } from "../screens/onboarding/OnboardingScreen";
import { CompleteGoogleProfileScreen } from "../screens/auth/CompleteGoogleProfileScreen";
import { authRoutes } from "../constants/routes";
import { useAuthStore } from "../store/authStore";
import type { AuthStackParamList } from "./types";

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  const needsProfileComplete = useAuthStore((s) => s.needsProfileComplete);

  return (
    <Stack.Navigator
      initialRouteName={
        needsProfileComplete
          ? authRoutes.completeGoogleProfile
          : authRoutes.onboarding
      }
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name={authRoutes.onboarding} component={OnboardingScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      <Stack.Screen name="VerifyCode" component={VerifyCodeScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen
        name={authRoutes.completeGoogleProfile}
        component={CompleteGoogleProfileScreen}
      />
    </Stack.Navigator>
  );
}
