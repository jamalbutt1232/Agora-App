import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";

import {
  APP_CTA_SHADOW,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { AppModalOverlay } from "./AppModalOverlay";
import { AppModalShell } from "./AppModalShell";
import { inferModalVariant } from "./modalTheme";
import type { AppAlertButton, AppAlertPayload } from "./types";

function ModalButton({
  button,
  onPress,
  compact,
}: {
  button: AppAlertButton;
  onPress: () => void;
  compact?: boolean;
}) {
  const style = button.style ?? "default";
  const isPrimary = style === "default";
  const isDestructive = style === "destructive";
  const isCancel = style === "cancel";

  return (
    <Pressable
      onPress={onPress}
      className={`items-center justify-center rounded-[14px] active:opacity-90 ${
        compact ? "min-h-[46px] flex-1 px-2" : "min-h-[50px] w-full px-4"
      }`}
      style={[
        isPrimary
          ? [{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]
          : isDestructive
            ? { backgroundColor: "#dc2626" }
            : isCancel
              ? { backgroundColor: APP_SURFACE_LAVENDER }
              : {
                  backgroundColor: "#fff",
                  borderWidth: 2,
                  borderColor: `${APP_PRIMARY}28`,
                },
      ]}
    >
      <Text
        className="font-button text-[15px]"
        style={{
          color:
            isPrimary || isDestructive
              ? "#fff"
              : isCancel
                ? APP_PRIMARY
                : APP_PRIMARY,
        }}
        numberOfLines={1}
      >
        {button.text}
      </Text>
    </Pressable>
  );
}

type Props = {
  visible: boolean;
  payload: AppAlertPayload | null;
  onDismiss: () => void;
};

export function AppAlertDialog({ visible, payload, onDismiss }: Props) {
  const { t } = useTranslation();
  if (!visible || !payload) return null;

  const variant = payload.variant ?? inferModalVariant(payload.title);
  const buttons =
    payload.buttons?.length && payload.buttons.length > 0
      ? payload.buttons
      : [{ text: t("common.ok"), style: "default" as const }];

  const useRow =
    buttons.length === 2 &&
    buttons.some((b) => b.style === "cancel") &&
    buttons.some((b) => b.style !== "cancel");

  function onButtonPress(btn: AppAlertButton) {
    onDismiss();
    btn.onPress?.();
  }

  return (
    <AppModalOverlay visible={visible} onClose={onDismiss} placement="center">
      <AppModalShell
        variant={variant}
        title={payload.title}
        message={payload.message}
        onClose={onDismiss}
      >
        <View className={useRow ? "flex-row gap-2.5" : "gap-2.5"}>
          {buttons.map((btn, i) => (
            <ModalButton
              key={`${btn.text}-${i}`}
              button={btn}
              onPress={() => onButtonPress(btn)}
              compact={useRow}
            />
          ))}
        </View>
      </AppModalShell>
    </AppModalOverlay>
  );
}