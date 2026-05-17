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
import { useCitizenRequestPasswordReset } from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../navigation/types";
import {
  formatPasswordRequestAlertMessage,
  buildAuthNetworkFailureMessage,
  getAuthNetworkFailureHint,
} from "../../utils/errorHandler";

const LOGO = require("../../assets/logos/logo.png");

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
  const logoWidth = Math.min(screenWidth / 1.5, 400);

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
      Alert.alert(t("common.success"), t("forgot.successBody"));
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
      Alert.alert(t("common.errorTitle"), formatPasswordRequestAlertMessage(raw));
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
          {t("forgot.title")}
        </Text>
        <Text className="px-[15px] py-[15px] text-center text-lg font-normal leading-6 text-[#616161]">
          {t("forgot.instruction")}
        </Text>

        <View className="px-[17px] py-2">
          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("common.email")}</Text>
            <View
              className={`border bg-white ${fieldError ? "border-red-600" : "border-black"}`}
            >
              <TextInput
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  if (fieldError) setFieldError(undefined);
                }}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="done"
                onSubmitEditing={onSubmitRequest}
                className="px-3 py-3 text-base text-neutral-900"
                placeholderTextColor="#9ca3af"
              />
            </View>
            {fieldError ? (
              <Text className="mt-1 text-sm text-red-600">{fieldError}</Text>
            ) : null}
          </View>

          {requestMutation.isPending ? (
            <View className="items-center py-6">
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : (
            <View className="items-center p-2">
              <Pressable
                onPress={onSubmitRequest}
                className="rounded-full bg-primary px-10 py-4 shadow-lg shadow-black/25 active:opacity-90"
                style={{ elevation: 6 }}
              >
                <Text className="text-center text-lg font-bold text-white">
                  {t("forgot.continue")}
                </Text>
              </Pressable>
            </View>
          )}

          <View className="mt-5 flex-row flex-wrap items-center justify-center px-2 py-2">
            <Text className="text-sm font-bold text-neutral-900">
              {t("forgot.hasCodeFull")}
            </Text>
            <Pressable
              onPress={() =>
                navigation.navigate("ResetPassword", {
                  email: email.trim(),
                })
              }
              className="p-2"
              hitSlop={4}
            >
              <Text className="text-sm font-bold text-blue-600">{t("common.clickHere")}</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
