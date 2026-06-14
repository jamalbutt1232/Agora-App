import * as Linking from "expo-linking";
import { useEffect } from "react";
import { AppState } from "react-native";

import {
  devLogPoliticianPaymentReturn,
  isPoliticianPaymentReturnUrl,
  routePoliticianPaymentReturnUrl,
} from "../../services/politicianPaymentReturn";

/**
 * Global Stripe return handler: cold start, foreground URL events, and resume.
 * Routes even before auth hydrates; payment confirmation runs on PoliticianRequestScreen.
 */
export function PoliticianPaymentReturnHandler() {
  useEffect(() => {
    function onUrl(url: string | null) {
      if (!url || !isPoliticianPaymentReturnUrl(url)) {
        return;
      }
      devLogPoliticianPaymentReturn("received payment return URL");
      routePoliticianPaymentReturnUrl(url);
    }

    void Linking.getInitialURL().then(onUrl);

    const linkSub = Linking.addEventListener("url", ({ url }) => {
      onUrl(url);
    });

    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void Linking.getInitialURL().then(onUrl);
      }
    });

    return () => {
      linkSub.remove();
      appStateSub.remove();
    };
  }, []);

  return null;
}
