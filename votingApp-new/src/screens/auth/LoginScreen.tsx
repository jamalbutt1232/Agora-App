import { appAlert } from "../../utils/appAlert";
import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import axios from "axios";

import { AuthFieldShell } from "../../components/auth/AuthFieldShell";
import { KeyboardAwareForm } from "../../components/common/KeyboardAwareForm";
import { PrimaryCta } from "../../components/ui/PrimaryCta";
import { colors } from "../../constants/colors";
import {
  GoogleSignInButton,
  mapGoogleSignInError } from "../../components/auth/GoogleSignInButton";
import { useCitizenLogin, useGoogleSignIn } from "../../hooks/useAuth";
import { authRoutes } from "../../constants/routes";
import type { AuthStackParamList } from "../../navigation/types";
import {
  clearRememberedCitizenSession,
  loadRememberedCitizenSessionJson } from "../../services/storageService";
import { useAuthStore } from "../../store/authStore";
import {
  isUserNotVerifiedError,
  mapCitizenLoginError,
  buildAuthNetworkFailureMessage,
  getAuthNetworkFailureHint,
} from "../../utils/errorHandler";
import { parseCitizenSessionJson } from "../../utils/helpers";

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

type AuthNav = NativeStackNavigationProp<AuthStackParamList>;

type FieldErrors = {
  email?: string;
  password?: string;
};

export function LoginScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const setSession = useAuthStore((s) => s.setSession);
  const logoSize = Math.min(screenWidth * 0.42, 168);
  const headerHeight = 200 + insets.top;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  /** When true, password is hidden (matches Flutter `obscureText: _passwordVisible`). */
  const [passwordObscured, setPasswordObscured] = useState(true);
  const [rememberedJson, setRememberedJson] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const loginMutation = useCitizenLogin();
  const googleMutation = useGoogleSignIn();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const json = await loadRememberedCitizenSessionJson();
      if (!cancelled) setRememberedJson(json);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const rememberedSession = rememberedJson
    ? parseCitizenSessionJson(rememberedJson)
    : null;

  function onQuickLoginAsRemembered() {
    if (!rememberedJson) return;
    const session = parseCitizenSessionJson(rememberedJson);
    if (!session) return;
    setSession(session);
    if (!rememberMe) {
      clearRememberedCitizenSession();
    }
  }

  function runFieldValidation(): boolean {
    const e = email.trim();
    const next: FieldErrors = {};
    if (!e) next.email = t("login.fieldEmailRequired");
    else if (!e.includes("@")) next.email = t("login.fieldEmailInvalid");
    if (!password) next.password = t("login.fieldPasswordRequired");
    else if (password.length < 8) {
      next.password = t("login.fieldPasswordShort");
    }
    setFieldErrors(next);
    return !next.email && !next.password;
  }

  async function onGoogleSignIn() {
    try {
      const result = await googleMutation.mutateAsync({ remember: rememberMe });
      if (result.needsProfile) {
        navigation.navigate(authRoutes.completeGoogleProfile);
      }
    } catch (unknownErr) {
      if (axios.isAxiosError(unknownErr) && !unknownErr.response) {
        appAlert(
          t("common.connectionFailed"),
          buildAuthNetworkFailureMessage(
            unknownErr.message,
            getAuthNetworkFailureHint(),
          ),
        );
        return;
      }
      appAlert(t("common.errorTitle"), mapGoogleSignInError(unknownErr));
    }
  }

  async function onSubmit() {
    if (!runFieldValidation()) {
      return;
    }

    try {
      await loginMutation.mutateAsync({
        email: email.trim(),
        password,
        remember: rememberMe,
      });
    } catch (unknownErr) {
      if (axios.isAxiosError(unknownErr) && !unknownErr.response) {
        const code =
          unknownErr.code ??
          (unknownErr.cause instanceof Error
            ? unknownErr.cause.message
            : undefined);
        const detail = [unknownErr.message, code].filter(Boolean).join(" — ");
        appAlert(
          t("common.connectionFailed"),
          buildAuthNetworkFailureMessage(detail, getAuthNetworkFailureHint()),
        );
        return;
      }

      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);

      if (isUserNotVerifiedError(raw)) {
        appAlert(
          t("login.notVerifiedTitle"),
          mapCitizenLoginError(raw),
          [
            {
              text: t("login.verifyOkay"),
              onPress: () =>
                navigation.navigate("VerifyCode", {
                  email: email.trim(),
                }),
            },
          ],
        );
        return;
      }

      appAlert(t("common.errorTitle"), mapCitizenLoginError(raw));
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
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              }
            }}
            className="mb-4 h-10 w-10 items-center justify-center rounded-full active:opacity-80"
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

          <View className="items-center pb-4">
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
              className="mt-3 text-center font-heading text-[26px]"
              style={{ color: PRIMARY }}
            >
              {t("login.title")}
            </Text>
            <View
              className="mt-2 h-[3px] rounded-full"
              style={{ width: 40, backgroundColor: PRIMARY, opacity: 0.35 }}
            />
          </View>

          {rememberedSession ? (
            <Pressable
              onPress={onQuickLoginAsRemembered}
              className="mb-3 flex-row items-center justify-between rounded-[14px] border px-4 py-3.5 active:opacity-95"
              style={{
                backgroundColor: "rgba(255,255,255,0.95)",
                borderColor: `${PRIMARY}14`,
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 3 },
                shadowOpacity: 0.06,
                shadowRadius: 8,
                elevation: 3,
              }}
            >
              <Text
                className="mr-2 flex-1 font-heading text-[15px] text-neutral-900"
                numberOfLines={1}
              >
                {t("login.loginAs", { name: rememberedSession.uName })}
              </Text>
              <MaterialIcons name="arrow-forward-ios" size={22} color={PRIMARY} />
            </Pressable>
          ) : null}

          <Text
            className="mb-4 text-center text-[15px] leading-[22px]"
            style={{ color: "#5A5A5A" }}
          >
            {t("login.instruction")}
          </Text>

          <View className="gap-1">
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
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  returnKeyType="next"
                  className="px-4 py-3.5 text-base text-neutral-900"
                  placeholderTextColor="#9ca3af"
                />
              </AuthFieldShell>
              {fieldErrors.email ? (
                <Text className="mt-1 text-sm text-red-600">
                  {fieldErrors.email}
                </Text>
              ) : null}
            </View>

            <View className="py-1.5">
              <Text className="mb-1.5 text-[14px] font-medium text-neutral-500">
                {t("common.password")}
              </Text>
              <AuthFieldShell
                hasError={Boolean(fieldErrors.password)}
                row
              >
                <TextInput
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        password: undefined,
                      }));
                    }
                  }}
                  secureTextEntry={passwordObscured}
                  textContentType="password"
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

            <Pressable
              onPress={() => setRememberMe((v) => !v)}
              className="mt-1 flex-row items-center py-2"
            >
              <View
                className={`mr-3 h-5 w-5 items-center justify-center rounded-[4px] border-2 ${
                  rememberMe ? "border-primary bg-primary" : "border-neutral-400 bg-white"
                }`}
              >
                {rememberMe ? (
                  <MaterialIcons name="check" size={14} color="#fff" />
                ) : null}
              </View>
              <Text className="flex-1 text-[15px] text-neutral-800">
                {t("login.rememberMe")}
              </Text>
            </Pressable>

            <PrimaryCta
              label={t("common.login")}
              onPress={onSubmit}
              loading={loginMutation.isPending}
              disabled={googleMutation.isPending || loginMutation.isPending}
              className="mt-3 h-[54px] w-full"
            />

            <GoogleSignInButton
              onPress={onGoogleSignIn}
              loading={googleMutation.isPending}
              disabled={loginMutation.isPending}
            />
          </View>

          <View className="mt-6 flex-row flex-wrap items-center justify-center">
            <Text className="text-sm font-semibold text-neutral-700">
              {t("login.forgotPrompt")}
            </Text>
            <Pressable
              onPress={() =>
                navigation.navigate("ForgotPassword", {
                  prefilledEmail: email.trim(),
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
    </KeyboardAwareForm>
  );
}
