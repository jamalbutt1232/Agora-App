import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import axios from "axios";

import { AuthFieldShell } from "../../components/auth/AuthFieldShell";
import { KeyboardAwareForm } from "../../components/common/KeyboardAwareForm";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { colors } from "../../constants/colors";
import { useCitizenRequestPasswordReset } from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../navigation/types";
import {
  formatPasswordRequestAlertMessage,
  buildAuthNetworkFailureMessage,
  getAuthNetworkFailureHint,
} from "../../utils/errorHandler";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");
const PRIMARY = colors.primary;
const CANVAS = "#F5F2FA";

const BRAND_ORBS: {
  color: string;
  size: number;
  style: { top?: string; left?: string; right?: string };
}[] = [
  { color: "#FF9F43", size: 72, style: { top: "4%", left: "-14%" } },
  { color: "#2ECC71", size: 64, style: { top: "2%", right: "-16%" } },
  { color: PRIMARY, size: 56, style: { top: "18%", right: "-12%" } },
];

/** Flutter `passwordrequest_screen.dart` email check. */
const EMAIL_HAS_AT = (v: string) => v.includes("@");

type AuthNav = NativeStackNavigationProp<AuthStackParamList>;
type ForgotRoute = RouteProp<AuthStackParamList, "ForgotPassword">;

export function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const route = useRoute<ForgotRoute>();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.38, 152);
  const headerHeight = 180 + insets.top;

  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const requestMutation = useCitizenRequestPasswordReset();

  useEffect(() => {
    const pre = route.params?.prefilledEmail?.trim();
    if (pre) setEmail(pre);
  }, [route.params?.prefilledEmail]);

  function validate(): boolean {
    const em = email.trim();
    if (!em) {
      setFieldError(t("forgot.fieldEmailRequired"));
      return false;
    }
    if (!EMAIL_HAS_AT(em)) {
      setFieldError(t("forgot.fieldEmailInvalid"));
      return false;
    }
    setFieldError(undefined);
    return true;
  }

  async function onSubmitRequest() {
    if (!validate()) return;
    const em = email.trim();
    try {
      await requestMutation.mutateAsync(em);
      navigation.navigate("ResetPassword", { email: em });
      appAlert(t("common.success"), t("forgot.successBody"));
    } catch (unknownErr) {
      if (axios.isAxiosError(unknownErr) && !unknownErr.response) {
        const codeErr =
          unknownErr.code ??
          (unknownErr.cause instanceof Error
            ? unknownErr.cause.message
            : undefined);
        const detail = [unknownErr.message, codeErr]
          .filter(Boolean)
          .join(" — ");
        appAlert(
          t("common.connectionFailed"),
          buildAuthNetworkFailureMessage(detail, getAuthNetworkFailureHint()),
        );
        return;
      }
      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);
      appAlert(t("common.errorTitle"), formatPasswordRequestAlertMessage(raw));
    }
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
              {t("forgot.title")}
            </Text>
            <View
              className="mt-2 h-[3px] rounded-full"
              style={{ width: 40, backgroundColor: PRIMARY, opacity: 0.35 }}
            />
            <Text
              className="mt-3 px-2 text-center text-[15px] leading-[22px]"
              style={{ color: "#5A5A5A" }}
            >
              {t("forgot.instruction")}
            </Text>
          </View>

          <View className="gap-0.5">
            <View className="py-1.5">
              <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
                {t("common.email")}
              </Text>
              <AuthFieldShell hasError={Boolean(fieldError)}>
                <TextInput
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (fieldError) setFieldError(undefined);
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  returnKeyType="done"
                  onSubmitEditing={onSubmitRequest}
                  className="px-4 py-3.5 text-base text-neutral-900"
                  placeholderTextColor="#9ca3af"
                />
              </AuthFieldShell>
              {fieldError ? (
                <Text className="mt-1 text-sm text-red-600">{fieldError}</Text>
              ) : null}
            </View>

            <PrimaryCta
              label={t("forgot.continue")}
              onPress={onSubmitRequest}
              loading={requestMutation.isPending}
              disabled={requestMutation.isPending}
              className="mt-3 h-[54px] w-full"
            />

            <View className="mt-6 flex-row flex-wrap items-center justify-center">
              <Text className="text-sm font-semibold text-neutral-700">
                {t("forgot.hasCodeFull")}
              </Text>
              <Pressable
                onPress={() =>
                  navigation.navigate("ResetPassword", {
                    email: email.trim(),
                  })
                }
                className="px-2 py-1"
                hitSlop={4}
              >
                <Text className="font-button text-sm" style={{ color: PRIMARY }}>
                  {t("common.clickHere")}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
    </KeyboardAwareForm>
  );
}
