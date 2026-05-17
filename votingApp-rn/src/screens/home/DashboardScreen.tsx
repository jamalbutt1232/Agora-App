import { Text, View } from "react-native";
import { useTranslation } from "react-i18next";

/** Placeholder — wire charts / summaries when migrating dashboard flows. */
export function DashboardScreen() {
  const { t } = useTranslation();

  return (
    <View className="flex-1 justify-center bg-white px-6">
      <Text className="text-center text-xl font-bold text-neutral-700">{t("dashboard.title")}</Text>
      <Text className="mt-3 text-center text-base text-neutral-600">{t("dashboard.subtitle")}</Text>
    </View>
  );
}
