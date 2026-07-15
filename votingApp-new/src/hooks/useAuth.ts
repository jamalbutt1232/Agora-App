import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  citizenLogin,
  citizenSignup,
  citizenVerifyEmail,
  citizenResendVerification,
  citizenRequestPasswordReset,
  citizenResetPassword,
  citizenCompleteGoogleProfile,
  type CitizenSession,
  type CitizenSignupInput,
  type CompleteGoogleProfileInput,
} from "../services/authService";
import { signInWithGoogle } from "../services/googleAuthService";
import { saveCitizenSessionJson } from "../services/storageService";
import { useAuthStore } from "../store/authStore";
import { citizenAuthToStorageJson } from "../utils/helpers";

/**
 * Login via React Query (network only). **Session is not the mutation cache:**
 * on success we persist to MMKV and set `useAuthStore` (see `onSuccess`).
 */
export function useCitizenLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  const qc = useQueryClient();

  return useMutation({
    /** Drop mutation result from cache quickly — auth state lives in Zustand + MMKV. */
    gcTime: 0,
    mutationFn: async (input: {
      email: string;
      password: string;
      remember: boolean;
    }) => {
      return citizenLogin(input.email, input.password);
    },
    onSuccess: (session: CitizenSession, variables) => {
      saveCitizenSessionJson(
        citizenAuthToStorageJson(session, false),
        variables.remember,
      );
      setSession(session, { needsProfile: false });
      void qc.removeQueries({ queryKey: ["publicFigures"] });
      void qc.removeQueries({ queryKey: ["publicFigure"] });
      void import("./usePushNotifications").then((m) =>
        m.registerPushNotificationsAfterLogin(),
      );
    },
  });
}

export function useCitizenSignup() {
  return useMutation({
    gcTime: 0,
    mutationFn: (input: CitizenSignupInput) => citizenSignup(input),
  });
}

export function useCitizenVerifyEmail() {
  return useMutation({
    gcTime: 0,
    mutationFn: (input: { email: string; vCode: string }) =>
      citizenVerifyEmail(input.email, input.vCode),
  });
}

export function useCitizenResendVerification() {
  return useMutation({
    gcTime: 0,
    mutationFn: (email: string) => citizenResendVerification(email),
  });
}

export function useCitizenRequestPasswordReset() {
  return useMutation({
    gcTime: 0,
    mutationFn: (email: string) => citizenRequestPasswordReset(email),
  });
}

export function useCitizenResetPassword() {
  return useMutation({
    gcTime: 0,
    mutationFn: (input: {
      email: string;
      vCode: string;
      password: string;
    }) => citizenResetPassword(input),
  });
}

export function useGoogleSignIn() {
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    gcTime: 0,
    mutationFn: (input?: { remember?: boolean }) => signInWithGoogle(),
    onSuccess: (result, variables) => {
      const remember = variables?.remember ?? true;
      saveCitizenSessionJson(
        citizenAuthToStorageJson(result.session, result.needsProfile),
        remember,
      );
      setSession(result.session, { needsProfile: result.needsProfile });
      if (!result.needsProfile) {
        void import("./usePushNotifications").then((m) =>
          m.registerPushNotificationsAfterLogin(),
        );
      }
    },
  });
}

export function useCompleteGoogleProfile() {
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    gcTime: 0,
    mutationFn: (input: CompleteGoogleProfileInput) =>
      citizenCompleteGoogleProfile(input),
    onSuccess: (result) => {
      saveCitizenSessionJson(
        citizenAuthToStorageJson(result.session, false),
        true,
      );
      setSession(result.session, { needsProfile: false });
      void import("./usePushNotifications").then((m) =>
        m.registerPushNotificationsAfterLogin(),
      );
    },
  });
}
