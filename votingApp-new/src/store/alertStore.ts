import { create } from "zustand";

import type { AppAlertPayload } from "../components/modals/types";

type AlertState = {
  visible: boolean;
  payload: AppAlertPayload | null;
  show: (payload: AppAlertPayload) => void;
  hide: () => void;
};

export const useAlertStore = create<AlertState>((set) => ({
  visible: false,
  payload: null,
  show: (payload) => set({ visible: true, payload }),
  hide: () => set({ visible: false, payload: null }),
}));
