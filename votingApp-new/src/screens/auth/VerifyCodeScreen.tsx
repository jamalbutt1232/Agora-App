import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AuthFieldShell } from "../../components/auth/AuthFieldShell";
import { KeyboardAwareForm } from "../../components/common/KeyboardAwareForm";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { colors } from "../../constants/colors";
import {
  useCitizenResendVerification,
  useCitizenVerifyEmail,
} from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../navigation/types";
import {
  mapCitizenVerifyError,
  resolveNetworkAlertMessage,
} from "../../utils/errorHandler";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");
const PRIMARY = colors.primary;
const CANVAS = "#F5F2FA";
const RESEND_COOLDOWN_SEC = 60;

const BRAND_ORBS: {
  color: string;
  size: number;
  style: { top?: string; left?: string; right?: string };
}[] = [
  { color: "#FF9F43", size: 72, style: { top: "4%", left: "-14%" } },
  { color: "#2ECC71", size: 64, style: { top: "2%", right: "-16%" } },
  { color: PRIMARY, size: 56, style: { top: "18%", right: "-12%" } },
];

type Route = RouteProp<AuthStackParamList, "VerifyCode">;
type AuthNav = NativeStackNavigationProp<AuthStackParamList>;

export function VerifyCodeScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const { params } = useRoute<Route>();
  const email = params?.email;
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.38, 152);
  const headerHeight = 180 + insets.top;

  const [code, setCode] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const verifyMutation = useCitizenVerifyEmail();
  const resendMutation = useCitizenResendVerification();

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  async function onSubmit() {
    if (!email) return;
    const trimmed = code.replace(/\D/g, "").trim();
    if (trimmed.length !== 6) {
      appAlert(t("verify.invalidTitle"), t("verify.invalidBody"));
      return;
    }

    try {
      await verifyMutation.mutateAsync({ email, vCode: trimmed });
      appAlert(t("verify.verifiedTitle"), t("verify.verifiedBody"), [
        {
          text: t("common.ok"),
          onPress: () => navigation.navigate("Login"),
        },
      ]);
    } catch (unknownErr) {
      const networkMsg = resolveNetworkAlertMessage(unknownErr);
      if (networkMsg) {
        appAlert(t("common.connectionFailed"), networkMsg);
        return;
      }
      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);
      appAlert(t("common.errorTitle"), mapCitizenVerifyError(raw));
    }
  }

  async function onResend() {
    if (!email || cooldown > 0 || resendMutation.isPending) return;
    try {
      await resendMutation.mutateAsync(email);
      setCooldown(RESEND_COOLDOWN_SEC);
      appAlert(t("common.success"), t("verify.resendSuccess"));
    } catch (unknownErr) {
      const networkMsg = resolveNetworkAlertMessage(unknownErr);
      if (networkMsg) {
        appAlert(t("common.connectionFailed"), networkMsg);
        return;
      }
      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);
      appAlert(t("common.errorTitle"), mapCitizenVerifyError(raw));
    }
  }

  if (!email) {
    return (
      <View
        className="flex-1 justify-center px-6"
        style={{
          backgroundColor: CANVAS,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        }}
      >
        <Text className="text-center text-base text-neutral-700">
          {t("verify.missingEmail")}
        </Text>
        <Pressable
          onPress={() => navigation.goBack()}
          className="mt-6 h-[54px] w-full items-center justify-center rounded-[14px] active:opacity-95"
          style={{ backgroundColor: PRIMARY }}
        >
          <Text className="font-button text-white">{t("common.back")}</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAwareForm
      style={{ backgroundColor: CANVAS }}
      scrollStyle={{ backgroundColor: CANVAS }}
    >
        <View
          pointerEvents="none"
          className="absolute left-0 right-0 overflow-hidden rounded-b-[44px]"
          style={{
            top: 0,
            height: headerHeight,
            backgroundColor: `${PRIMARY}16`,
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
                opacity: 0.15,
                ...orb.style,
              }}
            />
          ))}
        </View>

        <View style={{ paddingTop: insets.top + 8 }} className="px-5">
          <Pressable
            onPress={() => navigation.goBack()}
            className="mb-3 h-10 w-10 items-center justify-center rounded-full active:opacity-80"
            style={{
              backgroundColor: "rgba(255,255,255,0.9)",
              borderWidth: 1,
              borderColor: `${PRIMARY}18`,
            }}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t("common.backA11y")}
          >
            <MaterialIcons name="arrow-back" size={22} color={PRIMARY} />
          </Pressable>

          <View className="items-center pb-3">
            <View
              className="items-center justify-center"
              style={{ width: logoSize + 28, height: logoSize + 28 }}
            >
              <View
                pointerEvents="none"
                style={{
                  position: "absolute",
                  width: logoSize + 24,
                  height: logoSize + 24,
                  borderRadius: (logoSize + 24) / 2,
                  borderWidth: 1,
                  borderColor: `${PRIMARY}16`,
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
            <Text
              className="mt-2 text-center font-heading text-[24px]"
              style={{ color: PRIMARY }}
            >
              {t("verify.title")}
            </Text>
            <View
              className="mt-2 h-[3px] rounded-full"
              style={{ width: 40, backgroundColor: PRIMARY, opacity: 0.35 }}
            />
            <Text
              className="mt-3 px-2 text-center text-[15px] leading-[22px]"
              style={{ color: "#5A5A5A" }}
            >
              {t("verify.subtitle", { email })}
            </Text>
          </View>

          <View className="py-1.5">
            <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
              {t("verify.codeLabel")}
            </Text>
            <AuthFieldShell>
              <TextInput
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                returnKeyType="done"
                onSubmitEditing={onSubmit}
                className="px-4 py-4 text-center text-2xl font-semibold tracking-[8px] text-neutral-900"
                placeholder="000000"
                placeholderTextColor="#9ca3af"
              />
            </AuthFieldShell>
          </View>

          <PrimaryCta
            label={t("verify.submitBtn")}
            onPress={onSubmit}
            loading={verifyMutation.isPending}
            disabled={verifyMutation.isPending || resendMutation.isPending}
            className="mt-3 h-[54px] w-full"
          />

          <Pressable
            onPress={() => void onResend()}
            disabled={cooldown > 0 || resendMutation.isPending}
            className="mt-4 items-center py-3 active:opacity-80"
            accessibilityRole="button"
            accessibilityLabel={t("verify.resend")}
          >
            <Text
              className="text-[15px] font-medium"
              style={{
                color: cooldown > 0 ? "#9ca3af" : PRIMARY,
              }}
            >
              {cooldown > 0
                ? t("verify.resendCooldown", { seconds: cooldown })
                : t("verify.resend")}
            </Text>
          </Pressable>
        </View>
    </KeyboardAwareForm>
  );
}
