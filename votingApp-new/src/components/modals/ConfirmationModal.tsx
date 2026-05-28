import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import {
  APP_CTA_SHADOW,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { AppModalOverlay } from "./AppModalOverlay";
import { AppModalShell } from "./AppModalShell";

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
};

/** Yes / No (or Confirm / Cancel) popup with app-themed layout. */
export function ConfirmationModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  destructive = false,
}: Props) {
  const { t } = useTranslation();

  return (
    <AppModalOverlay visible={visible} onClose={onCancel} placement="center">
      <AppModalShell variant="info" title={title} message={message} onClose={onCancel}>
        <View className="flex-row gap-2.5">
          <Pressable
            onPress={onCancel}
            className="min-h-[50px] flex-1 items-center justify-center rounded-[14px] active:opacity-90"
            style={{ backgroundColor: APP_SURFACE_LAVENDER }}
          >
            <Text className="font-button text-[15px]" style={{ color: APP_PRIMARY }}>
              {cancelLabel ?? t("common.cancel")}
            </Text>
          </Pressable>
          <Pressable
            onPress={onConfirm}
            className="min-h-[50px] flex-1 items-center justify-center rounded-[14px] active:opacity-90"
            style={[
              destructive
                ? { backgroundColor: "#dc2626" }
                : [{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW],
            ]}
          >
            <Text className="font-button text-[15px] text-white">
              {confirmLabel ?? t("common.confirm")}
            </Text>
          </Pressable>
        </View>
      </AppModalShell>
    </AppModalOverlay>
  );
}