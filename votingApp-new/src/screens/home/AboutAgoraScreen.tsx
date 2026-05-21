import { MaterialIcons } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");

function openInfoEmail() {
  void Linking.openURL("mailto:agorapp.info@gmail.com?subject=Agora%20Info");
}

export function AboutAgoraScreen() {
  const { t, i18n } = useTranslation();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.28, 112);

  const bullets = useMemo(
    () => t("about.bullets", { returnObjects: true }) as string[],
    [t, i18n.language],
  );

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ paddingBottom: 40 }}
      showsVerticalScrollIndicator={false}
    >
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 overflow-hidden rounded-b-[44px]"
        style={{
          top: 0,
          height: 88,
          backgroundColor: `${APP_PRIMARY}10`,
        }}
      />

      <View className="items-center px-5 pb-2 pt-5">
        <View
          className="items-center justify-center"
          style={{ width: logoSize + 24, height: logoSize + 24 }}
        >
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: logoSize + 20,
              height: logoSize + 20,
              borderRadius: (logoSize + 20) / 2,
              borderWidth: 1,
              borderColor: `${APP_PRIMARY}16`,
            }}
          />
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
              style={{
                width: logoSize,
                height: logoSize,
                backgroundColor: "transparent",
              }}
              resizeMode="contain"
              accessibilityLabel="AGORApp"
            />
          </View>
        </View>
        <Text
          className="mt-3 text-center font-heading text-[22px]"
          style={{ color: APP_PRIMARY }}
        >
          AGORApp
        </Text>
        <View
          className="mt-2 h-[3px] rounded-full"
          style={{ width: 40, backgroundColor: APP_PRIMARY, opacity: 0.35 }}
        />
      </View>

      <View className="mx-5 mt-2 p-4" style={APP_CARD_SHELL}>
        <Text
          className="text-[15px] leading-6"
          style={{ color: APP_INK_MUTED }}
        >
          {t("about.intro")}
        </Text>
      </View>

      <View className="mx-5 mt-4 overflow-hidden" style={APP_CARD_SHELL}>
        {bullets.map((item, i) => (
          <View
            key={i}
            className="flex-row px-4 py-3"
            style={
              i < bullets.length - 1
                ? { borderBottomWidth: 1, borderBottomColor: `${APP_PRIMARY}12` }
                : undefined
            }
          >
            <View
              className="mr-3 mt-0.5 h-7 w-7 items-center justify-center rounded-full"
              style={{ backgroundColor: APP_SURFACE_LAVENDER }}
            >
              <MaterialIcons name="check-circle" size={18} color={APP_PRIMARY} />
            </View>
            <Text className="max-w-[88%] flex-1 text-[15px] leading-6 text-neutral-800">
              {item}
            </Text>
          </View>
        ))}
      </View>

      <View className="mx-5 mt-6">
        <Pressable
          onPress={openInfoEmail}
          className="h-[54px] w-full flex-row items-center justify-center rounded-[14px] active:opacity-95"
          style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
        >
          <MaterialIcons name="mail-outline" size={22} color="#fff" />
          <Text className="ml-2 text-base font-button text-white">
            {t("about.emailCta")}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
