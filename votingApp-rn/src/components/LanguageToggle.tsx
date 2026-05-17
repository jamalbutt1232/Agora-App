import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import { setAppLanguage, type AppLanguage } from "../i18n/config";

type Props = {
  /** `compact`: single row for tight headers (e.g. onboarding). */
  variant?: "default" | "compact";
};

export function LanguageToggle({ variant = "default" }: Props) {
  const { t, i18n } = useTranslation();
  const resolved: AppLanguage = i18n.resolvedLanguage?.startsWith("it")
    ? "en"
    : "it";

  async function pick(lng: AppLanguage) {
    await setAppLanguage(lng);
  }

  return (
    <View
      className={
        variant === "compact"
          ? "flex-row flex-wrap items-center gap-2"
          : "gap-2 px-1"
      }
    >
      <Text className="text-sm font-semibold text-neutral-600">
        {t("drawer.language")}
      </Text>
      <View className="flex-row gap-2">
        <Pressable
          onPress={() => void pick("it")}
          className={`rounded-lg px-3 py-1.5 ${resolved === "it" ? "bg-primary" : "bg-neutral-200"}`}
          accessibilityRole="button"
          accessibilityState={{ selected: resolved === "it" }}
        >
          <Text
            className={`text-sm font-bold ${resolved === "it" ? "text-white" : "text-neutral-800"}`}
          >
            {t("drawer.it")}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => void pick("en")}
          className={`rounded-lg px-3 py-1.5 ${resolved === "en" ? "bg-primary" : "bg-neutral-200"}`}
          accessibilityRole="button"
          accessibilityState={{ selected: resolved === "en" }}
        >
          <Text
            className={`text-sm font-bold ${resolved === "en" ? "text-white" : "text-neutral-800"}`}
          >
            {t("drawer.en")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
