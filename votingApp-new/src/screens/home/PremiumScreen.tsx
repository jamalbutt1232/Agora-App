import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";

import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { useAuthStore } from "../../store/authStore";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");

export function PremiumScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.24, 96);
  const isPremium = Boolean(useAuthStore((s) => s.session?.prem));

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      <View className="items-center px-5 pb-4 pt-6">
        <View
          className="items-center justify-center rounded-full"
          style={{
            width: logoSize + 8,
            height: logoSize + 8,
            backgroundColor: APP_SURFACE_LAVENDER,
          }}
        >
          <Image
            source={LOGO_ICON}
            style={{ width: logoSize, height: logoSize }}
            resizeMode="contain"
          />
        </View>
        <Text className="font-heading mt-4 text-center text-[24px]" style={{ color: APP_PRIMARY }}>
          {t("drawer.premium")}
        </Text>
      </View>

      <View className="mx-5 items-center p-6" style={APP_CARD_SHELL}>
        <View
          className="mb-4 h-16 w-16 items-center justify-center rounded-full"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <MaterialIcons name="workspace-premium" size={36} color={APP_PRIMARY} />
        </View>
        <Text className="text-center text-[15px] leading-6" style={{ color: APP_INK_MUTED }}>
          {t("premium.body")}
        </Text>
        {isPremium ? (
          <View
            className="mt-4 flex-row items-center rounded-full px-3 py-1.5"
            style={{ backgroundColor: APP_SURFACE_LAVENDER }}
          >
            <MaterialIcons name="verified" size={16} color={APP_PRIMARY} />
            <Text className="ml-1.5 text-xs font-semibold" style={{ color: APP_PRIMARY }}>
              {t("premium.activeBadge")}
            </Text>
          </View>
        ) : null}
      </View>

      <View className="mx-5 mt-6">
        <Pressable
          onPress={() => navigation.goBack()}
          className="h-[54px] w-full flex-row items-center justify-center rounded-[14px] active:opacity-95"
          style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
        >
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
          <Text className="ml-2 text-base font-button text-white">{t("common.back")}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
