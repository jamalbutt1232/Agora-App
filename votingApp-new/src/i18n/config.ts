import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Localization from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { ABOUT_AGORA_BULLETS, ABOUT_AGORA_INTRO } from "../constants/aboutAgoraContent";
import en from "./translations/en";
import it from "./translations/it";
import { ABOUT_BULLETS_EN, ABOUT_INTRO_EN } from "./translations/enAbout";

export const APP_LANGUAGE_STORAGE_KEY = "@votingapp_rn_locale_v1";

export type AppLanguage = "it" | "en";

function deviceDefaultLanguage(): AppLanguage {
  const code = Localization.getLocales()[0]?.languageCode?.toLowerCase();
  return code === "en" ? "en" : "it";
}

const resources = {
  it: {
    translation: {
      ...it,
      about: {
        ...it.about,
        intro: ABOUT_AGORA_INTRO,
        bullets: ABOUT_AGORA_BULLETS,
      },
    },
  },
  en: {
    translation: {
      ...en,
      about: {
        ...en.about,
        intro: ABOUT_INTRO_EN,
        bullets: ABOUT_BULLETS_EN,
      },
    },
  },
};

void i18n.use(initReactI18next).init({
  resources,
  lng: deviceDefaultLanguage(),
  fallbackLng: "it",
  supportedLngs: ["it", "en"],
  compatibilityJSON: "v4",
  interpolation: { escapeValue: false },
});

export async function hydrateAppLanguage(): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(APP_LANGUAGE_STORAGE_KEY);
    const next: AppLanguage =
      stored === "en" || stored === "it" ? stored : deviceDefaultLanguage();
    await i18n.changeLanguage(next);
  } catch {
    await i18n.changeLanguage("it");
  }
}

export async function setAppLanguage(lng: AppLanguage): Promise<void> {
  await AsyncStorage.setItem(APP_LANGUAGE_STORAGE_KEY, lng);
  await i18n.changeLanguage(lng);
}

export default i18n;