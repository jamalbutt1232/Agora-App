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

import {

  devLogPoliticianPremiumReturn,

  isPoliticianPremiumReturnUrl,

  normalizePoliticianPremiumRouteParams,

  parsePoliticianPremiumReturnUrl,

} from "../services/politicianPremiumReturn";

import { linkingPrefixesForPayment } from "../utils/politicianPaymentCheckout";

import type { RootStackParamList } from "./types";



/** Custom scheme (dev/prod) and Expo Go exp:// prefixes for Stripe return URLs. */

export const appLinking: LinkingOptions<RootStackParamList> = {

  prefixes: linkingPrefixesForPayment(),

  config: {

    screens: {

      Main: {

        screens: {

          PoliticianRequest: {

            path: "politician/payment/:outcome",

            parse: {

              outcome: (value: string) => value,

              session_id: (value: string) => value,

            },

          },

          Premium: {

            path: "politician/premium/:outcome",

            parse: {

              outcome: (value: string) => value,

              session_id: (value: string) => value,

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

                    name: "PoliticianRequest",

                    params: parsed,

                  },

                ],

              },

            },

          ],

        };

      }

    }



    if (isPoliticianPremiumReturnUrl(fullPath)) {

      const parsed = parsePoliticianPremiumReturnUrl(fullPath);

      if (parsed) {

        devLogPoliticianPremiumReturn("linking getStateFromPath", {

          premiumSuccess: parsed.premiumSuccess,

          premiumCancelled: parsed.premiumCancelled,

          hasSessionId: Boolean(parsed.session_id),

        });

        return {

          routes: [

            {

              name: "Main",

              state: {

                routes: [

                  {

                    name: "Premium",

                    params: parsed,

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

      const mainRoutes = state.routes[0]?.state?.routes;

      const politicianRoute = mainRoutes?.find((r) => r.name === "PoliticianRequest");

      if (politicianRoute?.params) {

        const normalized = normalizePoliticianPaymentRouteParams(

          politicianRoute.params as Record<string, unknown>,

        );

        if (normalized && politicianRoute) {

          Object.assign(politicianRoute, { params: normalized });

        }

      }

      const premiumRoute = mainRoutes?.find((r) => r.name === "Premium");

      if (premiumRoute?.params) {

        const normalized = normalizePoliticianPremiumRouteParams(

          premiumRoute.params as Record<string, unknown>,

        );

        if (normalized && premiumRoute) {

          Object.assign(premiumRoute, { params: normalized });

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

    if (url && isPoliticianPremiumReturnUrl(url)) {

      devLogPoliticianPremiumReturn("getInitialURL premium return");

    }

    return url;

  },

};


