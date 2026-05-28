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
import { useCitizenResetPassword } from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../navigation/types";
import {
  formatPasswordResetAlertMessage,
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

/** Flutter `passwordReset.dart` — same pattern as signup. */
const PASSWORD_STRONG_REGEX = /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9]).{8,}$/;

type AuthNav = NativeStackNavigationProp<AuthStackParamList>;
type ResetRoute = RouteProp<AuthStackParamList, "ResetPassword">;

type FieldErrors = Partial<
  Record<"email" | "vCode" | "password", string | undefined>
>;

export function ResetPasswordScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const route = useRoute<ResetRoute>();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.min(screenWidth * 0.38, 152);
  const headerHeight = 180 + insets.top;

  const [email, setEmail] = useState("");
  const [vCode, setVCode] = useState("");
  const [password, setPassword] = useState("");
  const [passwordObscured, setPasswordObscured] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const resetMutation = useCitizenResetPassword();

  useEffect(() => {
    const pre = route.params?.email?.trim();
    if (pre) setEmail(pre);
  }, [route.params?.email]);

  function validate(): boolean {
    const next: FieldErrors = {};
    const em = email.trim();
    if (!em) next.email = t("reset.fieldEmailRequired");
    else if (!em.includes("@")) next.email = t("reset.fieldEmailInvalid");

    const code = vCode.replace(/\D/g, "").trim();
    if (!code) {
      next.vCode = t("reset.fieldCodeRequired");
    } else if (code.length < 6 || !/^\d+$/.test(code)) {
      next.vCode = t("reset.fieldCodeInvalid");
    }

    const pw = password;
    if (!pw) next.password = t("reset.fieldPasswordRequired");
    else if (pw.length < 8) {
      next.password = t("reset.fieldPasswordShort");
    } else if (!PASSWORD_STRONG_REGEX.test(pw)) {
      next.password = t("reset.fieldPasswordWeak");
    }

    setFieldErrors(next);
    return !next.email && !next.vCode && !next.password;
  }

  async function onSubmit() {
    if (!validate()) return;
    const code = vCode.replace(/\D/g, "").trim();
    try {
      await resetMutation.mutateAsync({
        email: email.trim(),
        vCode: code,
        password,
      });
      appAlert(t("common.success"), t("reset.successBody"), [
        {
          text: t("reset.okay"),
          onPress: () => navigation.navigate("Login"),
        },
      ]);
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
      appAlert(t("common.errorTitle"), formatPasswordResetAlertMessage(raw));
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
              {t("reset.screenTitle")}
            </Text>
            <View
              className="mt-2 h-[3px] rounded-full"
              style={{ width: 40, backgroundColor: PRIMARY, opacity: 0.35 }}
            />
            <Text
              className="mt-3 px-2 text-center text-[15px] leading-[22px]"
              style={{ color: "#5A5A5A" }}
            >
              {t("reset.subtitle")}
            </Text>
          </View>

          <View className="gap-0.5">
            <View className="py-1.5">
              <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
                {t("common.email")}
              </Text>
              <AuthFieldShell hasError={Boolean(fieldErrors.email)}>
                <TextInput
                  value={email}
                  onChangeText={(v) => {
                    setEmail(v);
                    if (fieldErrors.email) {
                      setFieldErrors((e) => ({ ...e, email: undefined }));
                    }
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  className="px-4 py-3.5 text-base text-neutral-900"
                  placeholderTextColor="#9ca3af"
                />
              </AuthFieldShell>
              {fieldErrors.email ? (
                <Text className="mt-1 text-sm text-red-600">{fieldErrors.email}</Text>
              ) : null}
            </View>

            <View className="py-1.5">
              <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
                {t("reset.codeFieldLabel")}
              </Text>
              <AuthFieldShell hasError={Boolean(fieldErrors.vCode)}>
                <TextInput
                  value={vCode}
                  onChangeText={(v) => {
                    setVCode(v.replace(/\D/g, "").slice(0, 6));
                    if (fieldErrors.vCode) {
                      setFieldErrors((e) => ({ ...e, vCode: undefined }));
                    }
                  }}
                  keyboardType="number-pad"
                  maxLength={6}
                  returnKeyType="next"
                  className="px-4 py-3.5 text-center text-lg tracking-[6px] text-neutral-900"
                  placeholderTextColor="#9ca3af"
                />
              </AuthFieldShell>
              {fieldErrors.vCode ? (
                <Text className="mt-1 text-sm text-red-600">{fieldErrors.vCode}</Text>
              ) : null}
            </View>

            <View className="py-1.5">
              <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
                {t("common.password")}
              </Text>
              <AuthFieldShell hasError={Boolean(fieldErrors.password)} row>
                <TextInput
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    if (fieldErrors.password) {
                      setFieldErrors((e) => ({ ...e, password: undefined }));
                    }
                  }}
                  secureTextEntry={passwordObscured}
                  returnKeyType="done"
                  onSubmitEditing={onSubmit}
                  className="min-h-[50px] flex-1 px-4 py-3.5 pr-1 text-base text-neutral-900"
                  placeholderTextColor="#9ca3af"
                />
                <Pressable
                  onPress={() => setPasswordObscured((v) => !v)}
                  className="px-3 py-2"
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    passwordObscured
                      ? t("common.showPassword")
                      : t("common.hidePassword")
                  }
                >
                  <MaterialIcons
                    name={passwordObscured ? "visibility" : "visibility-off"}
                    size={22}
                    color={PRIMARY}
                  />
                </Pressable>
              </AuthFieldShell>
              {fieldErrors.password ? (
                <Text className="mt-1 text-sm text-red-600">
                  {fieldErrors.password}
                </Text>
              ) : null}
            </View>

            <PrimaryCta
              label={t("reset.continue")}
              onPress={onSubmit}
              loading={resetMutation.isPending}
              disabled={resetMutation.isPending}
              className="mt-3 h-[54px] w-full"
            />
          </View>
        </View>
    </KeyboardAwareForm>
  );
}
