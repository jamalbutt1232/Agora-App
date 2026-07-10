import type { QueryClient } from "@tanstack/react-query";

import { resetPushRegistration } from "../hooks/usePushNotifications";
import { clearPoliticianRequestCache } from "./politicianRequestStorage";
import { signOutFromGoogle } from "./googleAuthService";
import {
  clearAllCitizenSessions,
  clearCitizenSession,
} from "./storageService";
import { useAuthStore } from "../store/authStore";

type LogoutOptions = {
  /** When true, also clears remember-me + SecureStore (account deletion). */
  clearRemembered?: boolean;
  queryClient?: QueryClient;
};

/**
 * Full citizen logout:
 * - clears local JWT / session (always)
 * - signs out of native Google session (best-effort; never blocks logout)
 * - clears needsProfile / auth store
 * - clears React Query cache when provided
 *
 * Does not call Google revokeAccess() — that permanently disconnects the app
 * from the Google account and is reserved for explicit disconnect flows.
 */
export async function logoutCitizen(options: LogoutOptions = {}): Promise<void> {
  const userId = useAuthStore.getState().session?.userId;

  // Clear app session first so UI returns to auth even if Google sign-out fails.
  if (options.clearRemembered) {
    await clearAllCitizenSessions();
  } else {
    await clearCitizenSession();
  }
  useAuthStore.getState().setSession(null);

  if (userId) {
    try {
      await clearPoliticianRequestCache(userId);
    } catch {
      // Non-blocking.
    }
  }

  resetPushRegistration();

  if (options.queryClient) {
    options.queryClient.clear();
  }

  await signOutFromGoogle();
}
