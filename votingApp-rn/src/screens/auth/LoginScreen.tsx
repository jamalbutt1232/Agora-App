import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import axios from "axios";

import { colors } from "../../constants/colors";
import { useCitizenLogin } from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../navigation/types";
import {
  clearRememberedCitizenSession,
  loadRememberedCitizenSessionJson,
} from "../../services/storageService";
import { useAuthStore } from "../../store/authStore";
import {
  isUserNotVerifiedError,
  mapCitizenLoginError,
  buildAuthNetworkFailureMessage,
  getAuthNetworkFailureHint,
} from "../../utils/errorHandler";
import { parseCitizenSessionJson } from "../../utils/helpers";

const LOGO = require("../../assets/logos/logo.png");

type AuthNav = NativeStackNavigationProp<AuthStackParamList>;

type FieldErrors = {
  email?: string;
  password?: string;
};

export function LoginScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const insets = useSafeAreaInsets();
  const setSession = useAuthStore((s) => s.setSession);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  /** When true, password is hidden (matches Flutter `obscureText: _passwordVisible`). */
  const [passwordObscured, setPasswordObscured] = useState(true);
  const [rememberedJson, setRememberedJson] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const loginMutation = useCitizenLogin();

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
        Alert.alert(
          t("common.connectionFailed"),
          buildAuthNetworkFailureMessage(detail, getAuthNetworkFailureHint()),
        );
        return;
      }

      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);

      if (isUserNotVerifiedError(raw)) {
        Alert.alert(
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

      Alert.alert(t("common.errorTitle"), mapCitizenLoginError(raw));
    }
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-white"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: insets.top,
          paddingBottom: insets.bottom + 24,
        }}
        className="bg-white"
      >
        {/* Header: logo (Flutter max width 400, pt 50 pb 70 px 8) + back overlay */}
        <View className="relative px-2 pb-[70px] pt-[50px]">
          <View
            className="w-full max-w-[400px] self-center overflow-hidden"
            style={{ height: 140 }}
          >
            <Image
              source={LOGO}
              className="h-full w-full"
              resizeMode="contain"
              accessibilityLabel="VOTING APP"
            />
          </View>
          <Pressable
            onPress={() => {
              if (navigation.canGoBack()) {
                navigation.goBack();
              }
            }}
            className="absolute left-[15px] top-[40px] z-10 p-1 active:opacity-70"
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t("common.backA11y")}
          >
            <MaterialIcons
              name="arrow-back-ios"
              size={30}
              color="#404040"
            />
          </Pressable>
        </View>

        {/* Title — Flutter: 25 bold grey[700], padding 10 */}
        <Text className="px-2.5 py-2.5 text-center text-[25px] font-bold text-[#616161]">
          {t("login.title")}
        </Text>

        {/* Remember card — Material Card + row (Flutter horizontal 20, inner 10) */}
        {rememberedSession ? (
          <Pressable
            onPress={onQuickLoginAsRemembered}
            className="mx-5 mb-1 flex-row items-center justify-between rounded-sm border border-neutral-200 bg-white px-2.5 py-2.5 shadow-md shadow-black/10 active:bg-neutral-50"
            style={{
              elevation: 3,
            }}
          >
            <Text
              className="mr-2 flex-1 text-lg font-bold text-neutral-900"
              numberOfLines={1}
            >
              {t("login.loginAs", { name: rememberedSession.uName })}
            </Text>
            <MaterialIcons
              name="arrow-forward-ios"
              size={28}
              color={colors.primary}
            />
          </Pressable>
        ) : null}

        {/* Instruction — Flutter: padding 15, 18 normal grey[700] */}
        <Text className="px-[15px] py-[15px] text-center text-lg font-normal leading-6 text-[#616161]">
          {t("login.instruction")}
        </Text>

        {/* Form — Flutter: horizontal 17, vertical 8 */}
        <View className="px-[17px] py-2">
          {/* Email field — outlined, black border (Flutter OutlineInputBorder 1px) */}
          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("common.email")}</Text>
            <View
              className={`border bg-white ${
                fieldErrors.email ? "border-red-600" : "border-black"
              }`}
            >
              <TextInput
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                textContentType="emailAddress"
                returnKeyType="next"
                className="px-3 py-3 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </View>
            {fieldErrors.email ? (
              <Text className="mt-1 text-sm text-red-600">
                {fieldErrors.email}
              </Text>
            ) : null}
          </View>

          {/* Password + visibility icon (Flutter: primary color icons) */}
          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("common.password")}</Text>
            <View
              className={`flex-row items-center border bg-white ${
                fieldErrors.password ? "border-red-600" : "border-black"
              }`}
            >
              <TextInput
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                secureTextEntry={passwordObscured}
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={onSubmit}
                className="min-h-[48px] flex-1 px-3 py-3 pr-1 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
              <Pressable
                onPress={() => setPasswordObscured((v) => !v)}
                className="px-2 py-2"
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={
                  passwordObscured ? t("common.showPassword") : t("common.hidePassword")
                }
              >
                <MaterialIcons
                  name={passwordObscured ? "visibility" : "visibility-off"}
                  size={24}
                  color={colors.primary}
                />
              </Pressable>
            </View>
            {fieldErrors.password ? (
              <Text className="mt-1 text-sm text-red-600">
                {fieldErrors.password}
              </Text>
            ) : null}
          </View>

          {/* CheckboxListTile — leading checkbox, “Ricordati di me” */}
          <Pressable
            onPress={() => setRememberMe((v) => !v)}
            className="mt-1 flex-row items-center py-1"
          >
            <View
              className={`mr-3 h-5 w-5 items-center justify-center border-2 ${
                rememberMe ? "border-primary bg-primary" : "border-neutral-800 bg-white"
              }`}
            >
              {rememberMe ? (
                <MaterialIcons name="check" size={16} color="#fff" />
              ) : null}
            </View>
            <Text className="flex-1 text-base text-neutral-900">
              {t("login.rememberMe")}
            </Text>
          </Pressable>

          {/* Flutter: FloatingActionButton.extended — primary pill, bold 18 */}
          {loginMutation.isPending ? (
            <View className="items-center py-6">
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <View className="items-center p-2">
              <Pressable
                onPress={onSubmit}
                className="rounded-full bg-primary px-10 py-4 shadow-lg shadow-black/25 active:opacity-90"
                style={{ elevation: 6 }}
              >
                <Text className="text-center text-lg font-bold text-white">
                  {t("common.login")}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        <View className="h-5" />

        {/* Forgot password row — Flutter: bold 14 + blue link */}
        <View className="flex-row flex-wrap items-center justify-center p-2">
          <Text className="text-sm font-bold text-neutral-900">
            {t("login.forgotPrompt")}
          </Text>
          <Pressable
            onPress={() =>
              navigation.navigate("ForgotPassword", {
                prefilledEmail: email.trim(),
              })
            }
            className="p-2"
            hitSlop={4}
          >
            <Text className="text-sm font-bold text-blue-600">{t("common.clickHere")}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
