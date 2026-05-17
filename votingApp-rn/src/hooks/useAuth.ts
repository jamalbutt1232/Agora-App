import { useMutation } from "@tanstack/react-query";

import {
  citizenLogin,
  citizenSignup,
  citizenVerifyEmail,
  citizenRequestPasswordReset,
  citizenResetPassword,
  type CitizenSession,
  type CitizenSignupInput,
} from "../services/authService";
import { saveCitizenSessionJson } from "../services/storageService";
import { useAuthStore } from "../store/authStore";

/**
 * Login via React Query (network only). **Session is not the mutation cache:**
 * on success we persist to MMKV and set `useAuthStore` (see `onSuccess`).
 */
export function useCitizenLogin() {
  const setSession = useAuthStore((s) => s.setSession);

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
      const json = JSON.stringify({
        token: session.token,
        cId: session.cId,
        uName: session.uName,
        prem: session.prem,
        age: session.age,
        email: session.email,
        gender: session.gender,
        userId: session.userId,
      });
      saveCitizenSessionJson(json, variables.remember);
      setSession(session);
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
