import * as Linking from "expo-linking";
import { CommonActions } from "@react-navigation/native";

import { navigationRef } from "../navigation/navigationRef";

export const POLITICIAN_PREMIUM_SUCCESS_PATH =
  "votingapprn://politician/premium/success";
export const POLITICIAN_PREMIUM_CANCEL_PATH =
  "votingapprn://politician/premium/cancel";

export type PoliticianPremiumReturnParams = {
  premiumSuccess?: boolean;
  premiumCancelled?: boolean;
  session_id?: string;
  outcome?: string;
};

export function devLogPoliticianPremiumReturn(
  message: string,
  detail?: Record<string, unknown>,
): void {
  if (__DEV__) {
    console.log("[PoliticianPremiumReturn]", message, detail ?? "");
  }
}

export function isPoliticianPremiumReturnUrl(url: string): boolean {
  return (
    url.includes("politician/premium/success") ||
    url.includes("politician/premium/cancel")
  );
}

export function parsePoliticianPremiumSessionId(url: string): string | undefined {
  const parsed = Linking.parse(url);
  const raw = parsed.queryParams?.session_id;
  if (typeof raw === "string" && raw.trim()) {
    return raw.trim();
  }
  if (Array.isArray(raw) && typeof raw[0] === "string" && raw[0].trim()) {
    return raw[0].trim();
  }
  return undefined;
}

export function parsePoliticianPremiumReturnUrl(
  url: string,
): PoliticianPremiumReturnParams | null {
  if (!isPoliticianPremiumReturnUrl(url)) {
    return null;
  }

  if (url.includes("politician/premium/cancel")) {
    return { premiumCancelled: true };
  }

  return {
    premiumSuccess: true,
    session_id: parsePoliticianPremiumSessionId(url),
  };
}

export function normalizePoliticianPremiumRouteParams(
  params: PoliticianPremiumReturnParams & { outcome?: string },
): PoliticianPremiumReturnParams | null {
  if (params.premiumCancelled || params.outcome === "cancel") {
    return { premiumCancelled: true };
  }
  if (params.premiumSuccess || params.outcome === "success") {
    return {
      premiumSuccess: true,
      session_id: params.session_id?.trim() || undefined,
    };
  }
  return null;
}

const processedReturnUrls = new Set<string>();
let pendingPremiumReturnParams: PoliticianPremiumReturnParams | null = null;

export function flushPendingPoliticianPremiumReturn(): void {
  if (!pendingPremiumReturnParams) {
    return;
  }
  const params = pendingPremiumReturnParams;
  pendingPremiumReturnParams = null;
  navigateToPremiumWithReturn(params);
}

export function navigateToPremiumWithReturn(
  params: PoliticianPremiumReturnParams,
): void {
  if (!navigationRef.isReady()) {
    pendingPremiumReturnParams = params;
    devLogPoliticianPremiumReturn("navigation not ready; queued return params", {
      premiumSuccess: params.premiumSuccess,
      premiumCancelled: params.premiumCancelled,
      hasSessionId: Boolean(params.session_id),
    });
    return;
  }

  devLogPoliticianPremiumReturn("navigate to Premium", {
    premiumSuccess: params.premiumSuccess,
    premiumCancelled: params.premiumCancelled,
    hasSessionId: Boolean(params.session_id),
  });

  navigationRef.dispatch(
    CommonActions.navigate({
      name: "Main",
      params: {
        screen: "Premium",
        params,
      },
    }),
  );
}

export function routePoliticianPremiumReturnUrl(url: string): boolean {
  if (!isPoliticianPremiumReturnUrl(url)) {
    return false;
  }
  if (processedReturnUrls.has(url)) {
    devLogPoliticianPremiumReturn("duplicate return URL ignored");
    return false;
  }
  processedReturnUrls.add(url);

  const params = parsePoliticianPremiumReturnUrl(url);
  if (!params) {
    return false;
  }

  devLogPoliticianPremiumReturn("routing premium return URL", {
    hasSessionId: Boolean(params.session_id),
  });
  navigateToPremiumWithReturn(params);
  return true;
}
