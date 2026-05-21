import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { LanguageToggle } from "../../components/LanguageToggle";
import { colors } from "../../constants/colors";
import type { AuthStackParamList } from "../../navigation/types";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");
const PRIMARY = colors.primary;

const PALETTE = {
  canvas: "#F5F2FA",
  inkMuted: "#5A5A5A",
  signupSurface: "#EDE4F7",
  divider: "#D1D1D1",
  white: "#FFFFFF",
} as const;

const BRAND_ORBS: {
  color: string;
  size: number;
  style: { top?: string; bottom?: string; left?: string; right?: string };
}[] = [
  { color: "#FF9F43", size: 100, style: { top: "6%", left: "-12%" } },
  { color: "#2ECC71", size: 88, style: { top: "4%", right: "-14%" } },
  { color: "#3498DB", size: 72, style: { top: "28%", left: "-8%" } },
  { color: PRIMARY, size: 90, style: { top: "26%", right: "-10%" } },
];

const ELEVATION = {
  login: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  } satisfies ViewStyle,
  signup: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 4,
  } satisfies ViewStyle,
};

type AuthNav = NativeStackNavigationProp<AuthStackParamList>;

function ActionButton({
  label,
  onPress,
  icon,
  variant,
}: {
  label: string;
  onPress: () => void;
  icon: ReactNode;
  variant: "login" | "signup";
}) {
  const isLogin = variant === "login";
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="h-[54px] w-full flex-row items-center rounded-[14px] px-3 active:scale-[0.98]"
      style={[
        isLogin
          ? [
              ELEVATION.login,
              {
                backgroundColor: PALETTE.white,
                borderWidth: 1,
                borderColor: "rgba(113, 52, 176, 0.08)",
              },
            ]
          : [ELEVATION.signup, { backgroundColor: PALETTE.signupSurface }],
      ]}
    >
      <View className="w-10 items-center justify-center">{icon}</View>
      <Text
        className="flex-1 text-center font-heading text-[15px] text-neutral-900"
        numberOfLines={2}
      >
        {label}
      </Text>
      <View className="w-10" />
    </Pressable>
  );
}

export function OnboardingScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const logoSize = Math.min(screenWidth * 0.88, 360);
  const isCompact = screenWidth < 380;
  const taglineSize = isCompact ? 13 : 14;
  const taglineTracking = isCompact ? 0.5 : 1;
  const titleSize = isCompact ? 32 : 36;
  const headerHeight = Math.min(screenHeight * 0.34, 300);

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: PALETTE.canvas }}
      edges={["left", "right", "bottom"]}
    >
      <View
        pointerEvents="none"
        className="absolute left-0 right-0 overflow-hidden rounded-b-[44px]"
        style={{
          top: 0,
          height: headerHeight,
          backgroundColor: `${colors.primary}14`,
        }}
      >
        {BRAND_ORBS.map((orb, idx) => (
          <View
            key={idx}
            style={{
              position: "absolute",
              width: orb.size,
              height: orb.size,
              borderRadius: orb.size / 2,
              backgroundColor: orb.color,
              opacity: 0.14,
              ...(orb.style as ViewStyle),
            }}
          />
        ))}
      </View>

      <LanguageToggle variant="welcome" />

      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 22,
          paddingTop: 8,
          paddingBottom: 32,
        }}
      >
        <View className="items-center pt-2">
          <View
            className="items-center justify-center"
            style={{ width: logoSize + 32, height: logoSize + 32 }}
          >
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                width: logoSize + 28,
                height: logoSize + 28,
                borderRadius: (logoSize + 28) / 2,
                borderWidth: 1,
                borderColor: `${PRIMARY}14`,
              }}
            />
            <View
              pointerEvents="none"
              style={{
                position: "absolute",
                width: logoSize + 12,
                height: logoSize + 12,
                borderRadius: (logoSize + 12) / 2,
                borderWidth: 1,
                borderColor: `${PRIMARY}0A`,
              }}
            />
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

          <View className="mt-5 w-full items-center px-2">
            <Text
              className="text-center font-semibold uppercase"
              style={{
                color: PALETTE.inkMuted,
                fontSize: taglineSize,
                letterSpacing: taglineTracking,
                lineHeight: taglineSize + 10,
              }}
            >
              {t("onboarding.headline1")}
            </Text>

            <Text
              className="font-heading mt-3 text-center"
              style={{
                color: colors.primary,
                fontSize: titleSize,
                lineHeight: titleSize + 4,
              }}
            >
              {t("onboarding.headline2")}
            </Text>

            <View
              className="mt-2 h-[3px] rounded-full"
              style={{ width: 48, backgroundColor: PRIMARY, opacity: 0.35 }}
            />

            <Text
              className="mt-3 text-center font-semibold uppercase"
              style={{
                color: PALETTE.inkMuted,
                fontSize: taglineSize,
                letterSpacing: taglineTracking,
                lineHeight: taglineSize + 10,
              }}
            >
              {t("onboarding.headline3")}
            </Text>
          </View>
        </View>

        <View className="mt-9 w-full">
          <ActionButton
            variant="login"
            label={t("onboarding.loginCta")}
            onPress={() => navigation.navigate("Login")}
            icon={
              <MaterialIcons
                name="exit-to-app"
                size={24}
                color={colors.primary}
              />
            }
          />

          <View className="my-4 flex-row items-center">
            <View
              className="h-px flex-1"
              style={{ backgroundColor: PALETTE.divider }}
            />
            <Text
              className="mx-3 text-[13px] font-medium lowercase"
              style={{ color: PALETTE.inkMuted }}
            >
              {t("onboarding.or")}
            </Text>
            <View
              className="h-px flex-1"
              style={{ backgroundColor: PALETTE.divider }}
            />
          </View>

          <ActionButton
            variant="signup"
            label={t("onboarding.signupCta")}
            onPress={() => navigation.navigate("Signup")}
            icon={
              <View
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{ backgroundColor: colors.primary }}
              >
                <MaterialIcons name="add" size={22} color={PALETTE.white} />
              </View>
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
