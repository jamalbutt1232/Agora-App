import * as Linking from "expo-linking";
import { CommonActions } from "@react-navigation/native";

import { navigationRef } from "../navigation/navigationRef";
import { mainRoutes } from "../constants/routes";

/** Must match backend MOBILE_PAYMENT_* URLs and app.json scheme. */
export const POLITICIAN_PAYMENT_RETURN_PREFIX = "votingapprn://";

export const POLITICIAN_PAYMENT_SUCCESS_PATH =
  "votingapprn://politician/payment/success";
export const POLITICIAN_PAYMENT_CANCEL_PATH =
  "votingapprn://politician/payment/cancel";

export type PoliticianPaymentReturnParams = {
  paymentSuccess?: boolean;
  paymentCancelled?: boolean;
  session_id?: string;
  applicationId?: number;
};

export function devLogPoliticianPaymentReturn(
  message: string,
  detail?: Record<string, unknown>,
): void {
  if (__DEV__) {
    console.log("[PoliticianPaymentReturn]", message, detail ?? "");
  }
}

export function isPoliticianPaymentReturnUrl(url: string): boolean {
  return (
    url.includes("politician/payment/success") ||
    url.includes("politician/payment/cancel")
  );
}

export function parsePoliticianPaymentSessionId(url: string): string | undefined {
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

export function parsePoliticianPaymentReturnUrl(
  url: string,
): PoliticianPaymentReturnParams | null {
  if (!isPoliticianPaymentReturnUrl(url)) {
    return null;
  }

  if (url.includes("politician/payment/cancel")) {
    return { paymentCancelled: true };
  }

  return {
    paymentSuccess: true,
    session_id: parsePoliticianPaymentSessionId(url),
  };
}

export function paymentReturnKey(
  params: PoliticianPaymentReturnParams & { outcome?: string },
): string | null {
  if (params.paymentCancelled || params.outcome === "cancel") {
    return "cancel";
  }
  const sessionId = params.session_id?.trim();
  if (params.paymentSuccess || params.outcome === "success") {
    return sessionId ? `success:${sessionId}` : "success";
  }
  return null;
}

export function normalizePoliticianPaymentRouteParams(
  params: PoliticianPaymentReturnParams & { outcome?: string },
): PoliticianPaymentReturnParams | null {
  if (params.paymentCancelled || params.outcome === "cancel") {
    return { paymentCancelled: true, applicationId: params.applicationId };
  }
  if (params.paymentSuccess || params.outcome === "success") {
    return {
      paymentSuccess: true,
      session_id: params.session_id?.trim() || undefined,
      applicationId: params.applicationId,
    };
  }
  return null;
}

const processedReturnUrls = new Set<string>();

/** Application being paid; attached to return params when checkout opens. */
let pendingPaymentApplicationId: number | undefined;

export function setPendingPaymentApplicationId(applicationId: number | undefined): void {
  pendingPaymentApplicationId = applicationId;
}

export function consumePendingPaymentApplicationId(): number | undefined {
  const id = pendingPaymentApplicationId;
  pendingPaymentApplicationId = undefined;
  return id;
}

let pendingPaymentReturnParams: PoliticianPaymentReturnParams | null = null;

export function flushPendingPoliticianPaymentReturn(): void {
  if (!pendingPaymentReturnParams) {
    return;
  }
  const params = pendingPaymentReturnParams;
  pendingPaymentReturnParams = null;
  navigateToPoliticianRequestWithPaymentReturn(params);
}

export function navigateToPoliticianRequestWithPaymentReturn(
  params: PoliticianPaymentReturnParams,
): void {
  const appId = params.applicationId ?? consumePendingPaymentApplicationId();
  const withAppId =
    appId != null ? { ...params, applicationId: appId } : params;

  if (!navigationRef.isReady()) {
    pendingPaymentReturnParams = withAppId;
    devLogPoliticianPaymentReturn("navigation not ready; queued return params", {
      paymentSuccess: withAppId.paymentSuccess,
      paymentCancelled: withAppId.paymentCancelled,
      hasSessionId: Boolean(withAppId.session_id),
      hasApplicationId: withAppId.applicationId != null,
    });
    return;
  }

  devLogPoliticianPaymentReturn("navigate to PoliticianRequest", {
    paymentSuccess: withAppId.paymentSuccess,
    paymentCancelled: withAppId.paymentCancelled,
    hasSessionId: Boolean(withAppId.session_id),
    hasApplicationId: withAppId.applicationId != null,
  });

  navigationRef.dispatch(
    CommonActions.navigate({
      name: "Main",
      params: {
        screen: mainRoutes.homeTab,
        params: {
          screen: "PoliticianRequest",
          params: withAppId,
        },
      },
    }),
  );
}

/** Parse deep link and navigate with route params (deduped). Does not confirm payment. */
export function routePoliticianPaymentReturnUrl(url: string): boolean {
  if (!isPoliticianPaymentReturnUrl(url)) {
    return false;
  }
  if (processedReturnUrls.has(url)) {
    devLogPoliticianPaymentReturn("duplicate return URL ignored");
    return false;
  }
  processedReturnUrls.add(url);

  const params = parsePoliticianPaymentReturnUrl(url);
  if (!params) {
    return false;
  }

  devLogPoliticianPaymentReturn("routing payment return URL", {
    hasSessionId: Boolean(params.session_id),
  });
  navigateToPoliticianRequestWithPaymentReturn(params);
  return true;
}
