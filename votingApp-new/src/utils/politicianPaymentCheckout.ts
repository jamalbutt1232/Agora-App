import Constants from "expo-constants";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

import {
  devLogPoliticianPaymentReturn,
  navigateToPoliticianRequestWithPaymentReturn,
  routePoliticianPaymentReturnUrl,
  setPendingPaymentApplicationId,
} from "../services/politicianPaymentReturn";

const DEV_BUILD_SUCCESS_URL =
  "votingapprn://politician/payment/success?session_id={CHECKOUT_SESSION_ID}";
const DEV_BUILD_CANCEL_URL = "votingapprn://politician/payment/cancel";

/** True when running inside the Expo Go client (not a dev/production build). */
export function isExpoGo(): boolean {
  return Constants.appOwnership === "expo";
}

export type PoliticianPaymentRedirectUrls = {
  successUrl: string;
  cancelUrl: string;
};

/**
 * Stripe redirect URLs for politician registration fee.
 * Expo Go uses exp:// via Linking.createURL; dev/prod builds use votingapprn://.
 */
export function buildPoliticianPaymentRedirectUrls(): PoliticianPaymentRedirectUrls {
  if (isExpoGo()) {
    const successBase = Linking.createURL("politician/payment/success");
    const cancelUrl = Linking.createURL("politician/payment/cancel");
    const successUrl = `${successBase}?session_id={CHECKOUT_SESSION_ID}`;
    return { successUrl, cancelUrl };
  }
  return {
    successUrl: DEV_BUILD_SUCCESS_URL,
    cancelUrl: DEV_BUILD_CANCEL_URL,
  };
}

/** Prefix used by WebBrowser.openAuthSessionAsync to intercept Stripe return. */
export function buildPoliticianPaymentReturnPrefix(): string {
  if (isExpoGo()) {
    return Linking.createURL("politician/payment");
  }
  return "votingapprn://politician/payment";
}

export function linkingPrefixesForPayment(): string[] {
  const prefixes = ["votingapprn://"];
  try {
    const expoRoot = Linking.createURL("");
    if (expoRoot && !prefixes.includes(expoRoot)) {
      prefixes.push(expoRoot);
    }
  } catch {
    /* ignore */
  }
  return prefixes;
}

let checkoutInProgressApplicationId: number | undefined;

export function getCheckoutInProgressApplicationId(): number | undefined {
  return checkoutInProgressApplicationId;
}

export function clearCheckoutInProgressApplicationId(): void {
  checkoutInProgressApplicationId = undefined;
}

/**
 * Open Stripe Checkout and route success/cancel back into the app.
 * Uses WebBrowser.openAuthSessionAsync when available (Expo Go + dev builds).
 */
export async function openPoliticianStripeCheckout(
  checkoutUrl: string,
  applicationId: number,
): Promise<void> {
  setPendingPaymentApplicationId(applicationId);
  checkoutInProgressApplicationId = applicationId;

  const returnPrefix = buildPoliticianPaymentReturnPrefix();
  devLogPoliticianPaymentReturn("opening Stripe checkout", {
    applicationId,
    isExpoGo: isExpoGo(),
    returnPrefix,
  });

  try {
    const result = await WebBrowser.openAuthSessionAsync(checkoutUrl, returnPrefix);
    devLogPoliticianPaymentReturn("openAuthSessionAsync result", {
      type: result.type,
      hasUrl: "url" in result && Boolean(result.url),
    });

    if (result.type === "success" && "url" in result && result.url) {
      const handled = routePoliticianPaymentReturnUrl(result.url);
      if (!handled) {
        navigateToPoliticianRequestWithPaymentReturn({
          paymentSuccess: true,
          applicationId,
        });
      }
      return;
    }

    if (result.type === "cancel" || result.type === "dismiss") {
      navigateToPoliticianRequestWithPaymentReturn({
        paymentCancelled: true,
        applicationId,
      });
      return;
    }
  } catch (err) {
    devLogPoliticianPaymentReturn("openAuthSessionAsync failed, falling back to Linking", {
      message: err instanceof Error ? err.message : "unknown",
    });
  }

  const canOpen = await Linking.canOpenURL(checkoutUrl);
  if (!canOpen) {
    clearCheckoutInProgressApplicationId();
    throw new Error("Unable to open Stripe checkout URL");
  }
  await Linking.openURL(checkoutUrl);
}
