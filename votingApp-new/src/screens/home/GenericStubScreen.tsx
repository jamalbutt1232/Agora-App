import { MaterialIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import type { ComponentProps } from "react";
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
  APP_CARD_BORDER,
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import type { HomeStackParamList } from "../../navigation/types";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");

type Nav = NativeStackNavigationProp<HomeStackParamList, "Stub">;
type R = RouteProp<HomeStackParamList, "Stub">;
type MaterialIconName = ComponentProps<typeof MaterialIcons>["name"];

const STUB_ICONS: Record<string, MaterialIconName> = {
  classifica: "emoji-events",
  ricerca: "search",
  scadenza: "schedule",
  preferiti: "favorite",
  richiesta: "person-add",
  premium: "workspace-premium",
};

const STUB_BODY_KEYS = [
  "classifica",
  "ricerca",
  "scadenza",
  "preferiti",
  "richiesta",
  "premium",
] as const;

type StubBodyKey = (typeof STUB_BODY_KEYS)[number];

function isStubBodyKey(key: string): key is StubBodyKey {
  return (STUB_BODY_KEYS as readonly string[]).includes(key);
}

export function GenericStubScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const { params } = useRoute<R>();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.24, 96);

  const stubKey = params.stubKey ?? "";
  const featureIcon = STUB_ICONS[stubKey] ?? "construction";
  const bodyText = isStubBodyKey(stubKey)
    ? t(`stub.${stubKey}Body`)
    : t("stub.migrating");

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingBottom: 40,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 overflow-hidden rounded-b-[44px]"
        style={{
          top: 0,
          height: 100,
          backgroundColor: `${APP_PRIMARY}10`,
        }}
      />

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
            style={{
              width: logoSize,
              height: logoSize,
              backgroundColor: "transparent",
            }}
            resizeMode="contain"
          />
        </View>

        <Text
          className="font-heading mt-4 text-center text-[24px]"
          style={{ color: APP_PRIMARY }}
        >
          {params.title}
        </Text>
        <View
          className="mt-2 h-[3px] rounded-full"
          style={{ width: 48, backgroundColor: APP_PRIMARY, opacity: 0.35 }}
        />
      </View>

      {stubKey === "ricerca" ? (
        <View
          pointerEvents="none"
          className="mx-5 mb-3 flex-row items-center rounded-[14px] border bg-white px-4 py-3.5"
          style={{ borderColor: APP_CARD_BORDER, opacity: 0.85 }}
        >
          <MaterialIcons name="search" size={22} color={APP_PRIMARY} />
          <Text className="ml-3 flex-1 text-base" style={{ color: "#9ca3af" }}>
            {t("stub.ricercaSearchPreview")}
          </Text>
        </View>
      ) : null}

      <View className="mx-5 mt-1 items-center p-6" style={APP_CARD_SHELL}>
        <View
          className="mb-4 h-16 w-16 items-center justify-center rounded-full"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <MaterialIcons name={featureIcon} size={36} color={APP_PRIMARY} />
        </View>
        <Text
          className="text-center text-[15px] leading-6"
          style={{ color: APP_INK_MUTED }}
        >
          {bodyText}
        </Text>
        <View
          className="mt-4 flex-row items-center rounded-full px-3 py-1.5"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <MaterialIcons name="hourglass-top" size={16} color={APP_PRIMARY} />
          <Text
            className="ml-1.5 text-xs font-semibold"
            style={{ color: APP_PRIMARY }}
          >
            {t("stub.migrating")}
          </Text>
        </View>
      </View>

      <View className="mx-5 mt-6">
        <Pressable
          onPress={() => navigation.goBack()}
          className="h-[54px] w-full flex-row items-center justify-center rounded-[14px] active:opacity-95"
          style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
        >
          <MaterialIcons name="arrow-back" size={22} color="#fff" />
          <Text className="ml-2 text-base font-button text-white">
            {t("common.back")}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
