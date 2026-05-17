import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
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
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import axios from "axios";

import { colors } from "../../constants/colors";
import { useCitizenResetPassword } from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../navigation/types";
import {
  formatPasswordResetAlertMessage,
  buildAuthNetworkFailureMessage,
  getAuthNetworkFailureHint,
} from "../../utils/errorHandler";

const LOGO = require("../../assets/logos/logo.png");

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
  const logoWidth = Math.min(screenWidth / 1.5, 400);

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
      Alert.alert(t("common.success"), t("reset.successBody"), [
        {
          text: t("reset.okay"),
            onPress: () => navigation.navigate("Login"),
          },
        ],
      );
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
        Alert.alert(
          t("common.connectionFailed"),
          buildAuthNetworkFailureMessage(detail, getAuthNetworkFailureHint()),
        );
        return;
      }
      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);
      Alert.alert(t("common.errorTitle"), formatPasswordResetAlertMessage(raw));
    }
  }

  function borderClass(key: keyof FieldErrors) {
    return fieldErrors[key] ? "border-red-600" : "border-black";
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
          paddingBottom: insets.bottom + 32,
        }}
        className="bg-white"
      >
        <View className="relative px-2 pb-2 pt-[50px]">
          <View
            className="self-center overflow-hidden"
            style={{ width: logoWidth }}
          >
            <Image
              source={LOGO}
              className="h-[140px] w-full"
              resizeMode="cover"
              accessibilityLabel="AGORApp"
            />
          </View>
          <Pressable
            onPress={() => navigation.goBack()}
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

        <Text className="p-2.5 text-center text-[25px] font-bold text-[#616161]">
          {t("reset.screenTitle")}
        </Text>
        <Text className="px-[15px] py-[15px] text-center text-lg font-normal leading-6 text-[#616161]">
          {t("reset.subtitle")}
        </Text>

        <View className="px-[17px] py-2">
          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("common.email")}</Text>
            <View className={`border bg-white ${borderClass("email")}`}>
              <TextInput
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  if (fieldErrors.email) {
                    setFieldErrors((e) => ({ ...e, email: undefined }));
                  }
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                className="px-3 py-3 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </View>
            {fieldErrors.email ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.email}</Text>
            ) : null}
          </View>

          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">
              {t("reset.codeFieldLabel")}
            </Text>
            <View className={`border bg-white ${borderClass("vCode")}`}>
              <TextInput
                value={vCode}
                onChangeText={(t) => {
                  setVCode(t.replace(/\D/g, "").slice(0, 6));
                  if (fieldErrors.vCode) {
                    setFieldErrors((e) => ({ ...e, vCode: undefined }));
                  }
                }}
                keyboardType="number-pad"
                maxLength={6}
                returnKeyType="next"
                className="px-3 py-3 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </View>
            {fieldErrors.vCode ? (
              <Text className="mt-1 text-sm text-red-600">{fieldErrors.vCode}</Text>
            ) : null}
          </View>

          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("common.password")}</Text>
            <View
              className={`flex-row items-center border bg-white ${borderClass("password")}`}
            >
              <TextInput
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  if (fieldErrors.password) {
                    setFieldErrors((e) => ({ ...e, password: undefined }));
                  }
                }}
                secureTextEntry={passwordObscured}
                returnKeyType="done"
                onSubmitEditing={onSubmit}
                className="min-h-[48px] flex-1 px-3 py-3 pr-1 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
              <Pressable
                onPress={() => setPasswordObscured((v) => !v)}
                className="px-2 py-2"
                hitSlop={8}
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

          {resetMutation.isPending ? (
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
                  {t("reset.continue")}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
