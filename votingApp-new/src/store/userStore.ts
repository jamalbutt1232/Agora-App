import { create } from "zustand";

/** Extended profile / preferences — flesh out when profile screens are migrated. */
type UserState = {
  lastActiveAt: number | null;
  touch: () => void;
};

export const useUserStore = create<UserState>((set) => ({
  lastActiveAt: null,
  touch: () => set({ lastActiveAt: Date.now() }),
}));
