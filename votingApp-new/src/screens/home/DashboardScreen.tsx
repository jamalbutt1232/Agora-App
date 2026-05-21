import { MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import {
  Image,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import {
  APP_CANVAS,
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");

/** Placeholder — wire charts / summaries when migrating dashboard flows. */
export function DashboardScreen() {
  const { t } = useTranslation();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.28, 112);

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingBottom: 40,
        justifyContent: "center",
      }}
      showsVerticalScrollIndicator={false}
    >
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 overflow-hidden rounded-b-[44px]"
        style={{
          top: 0,
          height: 120,
          backgroundColor: `${APP_PRIMARY}10`,
        }}
      />

      <View className="items-center px-5 pb-4 pt-6">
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
          className="font-heading mt-4 text-center text-[24px]"
          style={{ color: APP_PRIMARY }}
        >
          {t("dashboard.title")}
        </Text>
        <View
          className="mt-2 h-[3px] rounded-full"
          style={{ width: 48, backgroundColor: APP_PRIMARY, opacity: 0.35 }}
        />
      </View>

      <View className="mx-5 mt-2 items-center p-6" style={APP_CARD_SHELL}>
        <View
          className="mb-4 h-16 w-16 items-center justify-center rounded-full"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <MaterialIcons name="dashboard" size={36} color={APP_PRIMARY} />
        </View>
        <Text className="text-center font-heading text-xl text-neutral-900">
          {t("dashboard.title")}
        </Text>
        <Text
          className="mt-3 text-center text-[15px] leading-6"
          style={{ color: APP_INK_MUTED }}
        >
          {t("dashboard.subtitle")}
        </Text>
      </View>
    </ScrollView>
  );
}
