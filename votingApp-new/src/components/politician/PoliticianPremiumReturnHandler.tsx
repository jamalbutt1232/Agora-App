import { useEffect } from "react";
import * as Linking from "expo-linking";

import {
  devLogPoliticianPremiumReturn,
  isPoliticianPremiumReturnUrl,
  routePoliticianPremiumReturnUrl,
} from "../../services/politicianPremiumReturn";

/**
 * Listens for Stripe Premium checkout deep links and routes to Premium screen.
 * Backend confirmation happens on Premium screen — never mark Premium active locally.
 */
export function PoliticianPremiumReturnHandler() {
  useEffect(() => {
    function onUrl(event: { url: string }) {
      if (!event.url || !isPoliticianPremiumReturnUrl(event.url)) {
        return;
      }
      devLogPoliticianPremiumReturn("received premium return URL");
      routePoliticianPremiumReturnUrl(event.url);
    }

    const sub = Linking.addEventListener("url", onUrl);
    return () => sub.remove();
  }, []);

  return null;
}
