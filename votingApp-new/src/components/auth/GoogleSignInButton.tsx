import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { colors } from "../../constants/colors";
import { appConfig } from "../../constants/appConfig";
import { mapGoogleSignInError } from "../../services/googleAuthService";

type Props = {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
};

export function GoogleSignInButton({ onPress, loading, disabled }: Props) {
  const { t } = useTranslation();

  const configured = Boolean(appConfig.googleWebClientId);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading || !configured}
      className="mt-3 h-[54px] w-full flex-row items-center justify-center rounded-[14px] border active:opacity-95"
      style={{
        backgroundColor: "#fff",
        borderColor: `${colors.primary}22`,
        opacity: configured ? 1 : 0.5,
      }}
      accessibilityRole="button"
      accessibilityLabel={t("google.signIn")}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <View className="flex-row items-center gap-3">
          <Text className="font-heading text-lg text-[#4285F4]">G</Text>
          <Text className="font-button text-[15px] text-neutral-800">
            {t("google.signIn")}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

export { mapGoogleSignInError };
