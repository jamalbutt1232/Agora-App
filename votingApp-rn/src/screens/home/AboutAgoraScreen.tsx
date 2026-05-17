import * as Linking from "expo-linking";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";

import { colors } from "../../constants/colors";

function openInfoEmail() {
  void Linking.openURL("mailto:agorapp.info@gmail.com?subject=Agora%20Info");
}

export function AboutAgoraScreen() {
  const { t, i18n } = useTranslation();
  const bullets = useMemo(
    () => t("about.bullets", { returnObjects: true }) as string[],
    [t, i18n.language],
  );

  return (
    <ScrollView className="flex-1 bg-white" contentContainerStyle={{ paddingBottom: 40 }}>
      <Text className="mx-8 mt-8 text-[15px] leading-6" style={{ color: colors.primary }}>
        {t("about.intro")}
      </Text>
      {bullets.map((item, i) => (
        <View key={i} className="flex-row px-4 py-2">
          <View className="mt-2 w-6 items-center">
            <Text className="text-base" style={{ color: colors.primary }}>
              ◆
            </Text>
          </View>
          <Text className="max-w-[88%] flex-1 py-2 pl-1 text-[15px] leading-6 text-neutral-800">
            {item}
          </Text>
        </View>
      ))}
      <Pressable
        onPress={openInfoEmail}
        className="mx-8 mt-6 self-start rounded-lg border border-primary px-4 py-3 active:opacity-80"
      >
        <Text className="font-semibold" style={{ color: colors.primary }}>
          {t("about.emailCta")}
        </Text>
      </Pressable>
    </ScrollView>
  );
}
