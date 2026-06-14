import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";

import {
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { AppModalOverlay } from "./AppModalOverlay";
import { AppModalShell } from "./AppModalShell";

type Props = {
  visible: boolean;
  busy?: boolean;
  onConfirm: (password: string) => void;
  onCancel: () => void;
};

/** Cross-platform password confirmation — `Alert.prompt` is iOS-only. */
export function DeleteAccountModal({ visible, busy = false, onConfirm, onCancel }: Props) {
  const { t } = useTranslation();
  const [password, setPassword] = useState("");

  function handleClose() {
    if (busy) return;
    setPassword("");
    onCancel();
  }

  function handleConfirm() {
    const trimmed = password.trim();
    if (!trimmed || busy) return;
    onConfirm(trimmed);
  }

  return (
    <AppModalOverlay visible={visible} onClose={handleClose} placement="center">
      <AppModalShell
        variant="error"
        title={t("profile.deleteAccount")}
        message={t("profile.deleteConfirm")}
        onClose={handleClose}
      >
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder={t("login.password")}
          placeholderTextColor={APP_INK_MUTED}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          editable={!busy}
          className="rounded-[12px] px-3 py-3 text-base text-neutral-900"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        />
        <View className="mt-4 flex-row gap-2.5">
          <Pressable
            onPress={handleClose}
            disabled={busy}
            className="min-h-[50px] flex-1 items-center justify-center rounded-[14px] active:opacity-90"
            style={{ backgroundColor: APP_SURFACE_LAVENDER, opacity: busy ? 0.6 : 1 }}
          >
            <Text className="font-button text-[15px]" style={{ color: APP_PRIMARY }}>
              {t("common.cancel")}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleConfirm}
            disabled={busy || !password.trim()}
            className="min-h-[50px] flex-1 items-center justify-center rounded-[14px] active:opacity-90"
            style={[
              { backgroundColor: "#dc2626", opacity: busy || !password.trim() ? 0.6 : 1 },
              APP_CTA_SHADOW,
            ]}
          >
            {busy ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="font-button text-[15px] text-white">{t("common.confirm")}</Text>
            )}
          </Pressable>
        </View>
      </AppModalShell>
    </AppModalOverlay>
  );
}
