import { create } from "zustand";

type AppState = {
  /** Global UI flags — extend as needed. */
  isBootstrapped: boolean;
  setBootstrapped: (value: boolean) => void;
};

export const useAppStore = create<AppState>((set) => ({
  isBootstrapped: false,
  setBootstrapped: (value) => set({ isBootstrapped: value }),
}));
