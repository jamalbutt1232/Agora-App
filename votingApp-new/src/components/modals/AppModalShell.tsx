import { MaterialIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
} from "../../constants/appTheme";
import { MODAL_VARIANT_THEME, type ModalVariant } from "./modalTheme";

type Props = {
  variant?: ModalVariant;
  title: string;
  message?: string;
  children?: ReactNode;
  onClose?: () => void;
  showAccentLine?: boolean;
};

/** Shared card chrome for alert / confirm / error popups. */
export function AppModalShell({
  variant = "info",
  title,
  message,
  children,
  onClose,
  showAccentLine = true,
}: Props) {
  const theme = MODAL_VARIANT_THEME[variant];

  return (
    <View className="overflow-hidden rounded-[18px]" style={APP_CARD_SHELL}>
      <View
        className="relative items-center px-5 pb-4 pt-5"
        style={{ backgroundColor: theme.headerBg }}
      >
        {onClose ? (
          <Pressable
            onPress={onClose}
            hitSlop={12}
            className="absolute right-3 top-3 h-8 w-8 items-center justify-center rounded-full active:opacity-80"
            style={{ backgroundColor: "rgba(255,255,255,0.85)" }}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <MaterialIcons name="close" size={20} color={theme.accent} />
          </Pressable>
        ) : null}

        <View
          className="items-center justify-center rounded-full"
          style={{
            width: 76,
            height: 76,
            borderWidth: 2,
            borderColor: theme.iconRing,
            backgroundColor: theme.iconBg,
          }}
        >
          <View
            className="h-[60px] w-[60px] items-center justify-center rounded-full"
            style={{ backgroundColor: `${theme.accent}12` }}
          >
            <MaterialIcons name={theme.name} size={34} color={theme.iconColor} />
          </View>
        </View>
      </View>

      <View className="px-5 pb-5 pt-4">
        <Text className="font-heading text-center text-xl leading-7 text-neutral-900">
          {title}
        </Text>
        {showAccentLine ? (
          <View
            className="mx-auto mt-2 h-[3px] rounded-full"
            style={{ width: 44, backgroundColor: theme.accent, opacity: 0.4 }}
          />
        ) : null}
        {message ? (
          <View
            className="mt-3 rounded-[12px] px-3 py-3"
            style={{ backgroundColor: `${APP_PRIMARY}06` }}
          >
            <Text
              className="font-body text-center text-[15px] leading-[22px]"
              style={{ color: APP_INK_MUTED }}
            >
              {message}
            </Text>
          </View>
        ) : null}
        {children ? <View className="mt-4">{children}</View> : null}
      </View>
    </View>
  );
}