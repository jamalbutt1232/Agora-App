import { MaterialIcons } from "@expo/vector-icons";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RouteProp } from "@react-navigation/native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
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
import { useCitizenVerifyEmail } from "../../hooks/useAuth";
import type { AuthStackParamList } from "../../navigation/types";
import {
  mapCitizenVerifyError,
  buildAuthNetworkFailureMessage,
  getAuthNetworkFailureHint,
} from "../../utils/errorHandler";

type Route = RouteProp<AuthStackParamList, "VerifyCode">;
type AuthNav = NativeStackNavigationProp<AuthStackParamList>;

export function VerifyCodeScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<AuthNav>();
  const { params } = useRoute<Route>();
  const email = params?.email;
  const insets = useSafeAreaInsets();

  const [code, setCode] = useState("");
  const verifyMutation = useCitizenVerifyEmail();

  async function onSubmit() {
    if (!email) return;
    const trimmed = code.replace(/\D/g, "").trim();
    if (trimmed.length !== 6) {
      Alert.alert(t("verify.invalidTitle"), t("verify.invalidBody"));
      return;
    }

    try {
      await verifyMutation.mutateAsync({ email, vCode: trimmed });
      Alert.alert(t("verify.verifiedTitle"), t("verify.verifiedBody"), [
        {
          text: t("common.ok"),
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
        Alert.alert(
          t("common.connectionFailed"),
          buildAuthNetworkFailureMessage(detail, getAuthNetworkFailureHint()),
        );
        return;
      }
      const raw =
        unknownErr instanceof Error ? unknownErr.message : String(unknownErr);
      Alert.alert(t("common.errorTitle"), mapCitizenVerifyError(raw));
    }
  }

  if (!email) {
    return (
      <View
        className="flex-1 justify-center bg-white px-6"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <Text className="text-center text-base text-neutral-700">
          {t("verify.missingEmail")}
        </Text>
        <Pressable
          onPress={() => navigation.goBack()}
          className="mt-6 self-center rounded-full bg-primary px-8 py-3"
        >
          <Text className="font-bold text-white">{t("common.back")}</Text>
        </Pressable>
      </View>
    );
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
        <View className="relative px-4 pb-4 pt-4">
          <Pressable
            onPress={() => navigation.goBack()}
            className="mb-4 self-start p-1 active:opacity-70"
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={t("common.backA11y")}
          >
            <MaterialIcons
              name="arrow-back-ios"
              size={28}
              color="#404040"
            />
          </Pressable>
          <Text className="text-center text-2xl font-bold text-[#616161]">
            {t("verify.title")}
          </Text>
          <Text className="mt-3 text-center text-base leading-6 text-neutral-600">
            {t("verify.subtitle", { email })}
          </Text>
        </View>

        <View className="px-[17px] py-2">
          <View className="p-2">
            <Text className="mb-1 text-base text-neutral-500">{t("verify.codeLabel")}</Text>
            <View className="border border-black bg-white">
              <TextInput
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                returnKeyType="done"
                onSubmitEditing={onSubmit}
                className="px-3 py-4 text-center text-2xl font-semibold tracking-[8px] text-neutral-900"
                placeholder="000000"
                placeholderTextColor="#9ca3af"
              />
            </View>
          </View>

          {verifyMutation.isPending ? (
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
                  {t("verify.submitBtn")}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
