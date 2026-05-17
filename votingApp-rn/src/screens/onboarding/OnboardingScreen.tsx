import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { useWindowDimensions } from "react-native";
import { Image, Pressable, ScrollView, Text, View } from "react-native";

import { LanguageToggle } from "../../components/LanguageToggle";
import { colors } from "../../constants/colors";
import type { AuthStackParamList } from "../../navigation/types";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");

type AuthNav = NativeStackNavigationProp<AuthStackParamList>;

function dividerWidth(screenWidth: number): number {
  const w = screenWidth / 3.5;
  return w > 200 ? 200 : w;
}

export function OnboardingScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const { width: screenWidth } = useWindowDimensions();
  const lineW = dividerWidth(screenWidth);

  return (
    <ScrollView
      className="flex-1 bg-white"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <View className="relative">
        <View className="absolute right-3 top-12 z-20">
          <LanguageToggle variant="compact" />
        </View>

        <View className="px-2 pt-28">
          <View
            className="self-center overflow-hidden"
            style={{ aspectRatio: 1 }}
          >
            <Image
              source={LOGO_ICON}
              className="h-40 w-40"
              resizeMode="cover"
              accessibilityLabel="AGORApp"
            />
          </View>
        </View>

        <Text className="px-[15px] pt-14 pb-[15px] text-center text-[22px] font-bold leading-7 text-[#616161]">
          {t("onboarding.headline1")}
        </Text>

        <Text
          className="px-[15px] py-[15px] text-center text-[30px] font-bold"
          style={{ color: colors.primary }}
        >
          {t("onboarding.headline2")}
        </Text>

        <Text className="px-[15px] py-[15px] text-center text-[22px] font-bold leading-7 text-[#616161]">
          {t("onboarding.headline3")}
        </Text>

        <View className="px-[15px] pb-[15px] pt-[30px]">
          <Pressable
            onPress={() => navigation.navigate("Login")}
            className="flex-row items-center justify-center self-center rounded-full border border-neutral-200 bg-white px-3 py-4 shadow-md shadow-black/10 active:bg-neutral-50"
            style={{ elevation: 4 }}
          >
            <MaterialIcons
              name="exit-to-app"
              size={24}
              color={colors.primary}
              style={{ marginRight: 8 }}
            />
            <Text className="text-center font-bold text-black">
              {t("onboarding.loginCta")}
            </Text>
          </Pressable>
        </View>

        <View className="flex-row items-center justify-center px-2">
          <View className="h-0.5 bg-neutral-400" style={{ width: lineW }} />
          <Text className="px-2 py-2 text-[15px] font-bold text-[#616161]">
            {t("onboarding.or")}
          </Text>
          <View className="h-0.5 bg-neutral-400" style={{ width: lineW }} />
        </View>

        <View className="p-[15px]">
          <Pressable
            onPress={() => navigation.navigate("Signup")}
            className="flex-row items-center justify-center self-center rounded-full bg-primary px-8 py-4 shadow-lg shadow-black/25 active:opacity-90"
            style={{ elevation: 6 }}
          >
            <MaterialIcons
              name="add-circle"
              size={24}
              color="#fff"
              style={{ marginRight: 8 }}
            />
            <Text className="text-center text-base font-bold text-white">
              {t("onboarding.signupCta")}
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
