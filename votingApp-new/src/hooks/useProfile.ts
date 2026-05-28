import { useMutation } from "@tanstack/react-query";

import type { CitizenSession } from "../services/authService";
import { citizenChangeDetails } from "../services/profileService";
import {
  loadRememberedCitizenSessionJson,
  saveCitizenSessionJson,
} from "../services/storageService";
import { useAuthStore } from "../store/authStore";

export function useCitizenUpdateProfile() {
  const setSession = useAuthStore((s) => s.setSession);

  return useMutation({
    gcTime: 0,
    mutationFn: async (input: {
      uName: string;
      age: string;
      cID: string;
      gender: string;
      picture?: string | null;
    }) => {
      const session = useAuthStore.getState().session;
      if (!session) throw new Error("Not logged in");
      const result = await citizenChangeDetails({
        uName: input.uName,
        email: session.email,
        gender: input.gender,
        cID: input.cID,
        age: input.age,
        picture: input.picture,
      });
      return { ...input, pictureUrl: result.picture };
    },
    onSuccess: async (variables) => {
      const prev = useAuthStore.getState().session;
      if (!prev) return;
      const next: CitizenSession = {
        ...prev,
        uName: variables.uName,
        age: variables.age,
        cId: variables.cID,
        gender: variables.gender,
        picture:
          variables.pictureUrl ?? prev.picture ?? null,
      };
      setSession(next);
      const remember =
        (await loadRememberedCitizenSessionJson()) != null;
      const json = JSON.stringify({
        token: next.token,
        cId: next.cId,
        uName: next.uName,
        prem: next.prem,
        age: next.age,
        email: next.email,
        gender: next.gender,
        userId: next.userId,
        picture: next.picture,
      });
      await saveCitizenSessionJson(json, remember);
    },
  });
}
