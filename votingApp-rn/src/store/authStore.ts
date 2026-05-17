import { create } from "zustand";

import type { CitizenSession } from "../services/authService";

/**
 * **Source of truth for auth after login** (JWT + profile fields from `/auth/login`).
 * Persisted separately via `storageService` (MMKV); do not rely on React Query cache for session.
 */
type AuthState = {
  session: CitizenSession | null;
  hydrated: boolean;
  setSession: (session: CitizenSession | null) => void;
  setHydrated: (value: boolean) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  hydrated: false,
  setSession: (session) => set({ session }),
  setHydrated: (hydrated) => set({ hydrated }),
}));
