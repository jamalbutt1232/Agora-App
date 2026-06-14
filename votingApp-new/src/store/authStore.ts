import { create } from "zustand";

import type { CitizenSession } from "../services/authService";

/**
 * **Source of truth for auth after login** (JWT + profile fields from `/auth/login`).
 * Persisted separately via `storageService` (MMKV); do not rely on React Query cache for session.
 */
type AuthState = {
  session: CitizenSession | null;
  /** When true, user has JWT but must finish age/gender/location on CompleteGoogleProfile. */
  needsProfileComplete: boolean;
  hydrated: boolean;
  setSession: (
    session: CitizenSession | null,
    options?: { needsProfile?: boolean },
  ) => void;
  setHydrated: (value: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  needsProfileComplete: false,
  hydrated: false,
  setSession: (session, options) =>
    set({
      session,
      needsProfileComplete:
        session != null ? Boolean(options?.needsProfile) : false,
    }),
  setHydrated: (hydrated) => set({ hydrated }),
}));

export function getAuthToken(): string | null {
  return useAuthStore.getState().session?.token ?? null;
}
