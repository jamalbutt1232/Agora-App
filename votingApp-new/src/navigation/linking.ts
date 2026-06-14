import {
  getStateFromPath as getDefaultStateFromPath,
  type LinkingOptions,
} from "@react-navigation/native";
import * as Linking from "expo-linking";

import {
  POLITICIAN_PAYMENT_RETURN_PREFIX,
  devLogPoliticianPaymentReturn,
  isPoliticianPaymentReturnUrl,
  normalizePoliticianPaymentRouteParams,
  parsePoliticianPaymentReturnUrl,
} from "../services/politicianPaymentReturn";
import { mainRoutes } from "../constants/routes";
import type { RootStackParamList } from "./types";

/**
 * Only register the custom app scheme — never exp:// or Expo dev launcher URLs.
 */
export const appLinking: LinkingOptions<RootStackParamList> = {
  prefixes: [POLITICIAN_PAYMENT_RETURN_PREFIX],
  config: {
    screens: {
      Main: {
        screens: {
          [mainRoutes.homeTab]: {
            screens: {
              PoliticianRequest: {
                path: "politician/payment/:outcome",
                parse: {
                  outcome: (value: string) => value,
                  session_id: (value: string) => value,
                },
              },
            },
          },
        },
      },
    },
  },
  getStateFromPath(path, options) {
    const fullPath = path.includes("://")
      ? path
      : `${POLITICIAN_PAYMENT_RETURN_PREFIX}${path.replace(/^\//, "")}`;

    if (isPoliticianPaymentReturnUrl(fullPath)) {
      const parsed = parsePoliticianPaymentReturnUrl(fullPath);
      if (parsed) {
        devLogPoliticianPaymentReturn("linking getStateFromPath", {
          paymentSuccess: parsed.paymentSuccess,
          paymentCancelled: parsed.paymentCancelled,
          hasSessionId: Boolean(parsed.session_id),
        });
        return {
          routes: [
            {
              name: "Main",
              state: {
                routes: [
                  {
                    name: mainRoutes.homeTab,
                    state: {
                      routes: [
                        {
                          name: "PoliticianRequest",
                          params: parsed,
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        };
      }
    }

    const state = getDefaultStateFromPath(path, options);
    if (state) {
      const homeRoutes = state.routes[0]?.state?.routes?.[0]?.state?.routes;
      const politicianRoute = homeRoutes?.find((r) => r.name === "PoliticianRequest");
      if (politicianRoute?.params) {
        const normalized = normalizePoliticianPaymentRouteParams(
          politicianRoute.params as Record<string, unknown>,
        );
        if (normalized && politicianRoute) {
          Object.assign(politicianRoute, { params: normalized });
        }
      }
    }
    return state;
  },
  async getInitialURL() {
    const url = await Linking.getInitialURL();
    if (url && isPoliticianPaymentReturnUrl(url)) {
      devLogPoliticianPaymentReturn("getInitialURL payment return");
    }
    return url;
  },
};
