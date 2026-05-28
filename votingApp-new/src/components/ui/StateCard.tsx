import { MaterialIcons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import {
  APP_CARD_SHELL,
  APP_CTA_SHADOW,
  APP_INK_MUTED,
  APP_PRIMARY,
} from "../../constants/appTheme";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

type Props = {
  icon: IconName;
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: ReactNode;
  className?: string;
};

/** Centered empty / error / info block inside the standard card shell. */
export function StateCard({
  icon,
  title,
  message,
  actionLabel,
  onAction,
  children,
  className = "mx-5",
}: Props) {
  return (
    <View className={`p-6 ${className}`} style={APP_CARD_SHELL}>
      <MaterialIcons
        name={icon}
        size={44}
        color={APP_PRIMARY}
        style={{ alignSelf: "center" }}
      />
      {title ? (
        <Text className="mt-4 text-center text-lg font-heading text-neutral-900">
          {title}
        </Text>
      ) : null}
      <Text
        className={`text-center text-base leading-6 ${title ? "mt-2" : "mt-4"}`}
        style={{ color: APP_INK_MUTED }}
      >
        {message}
      </Text>
      {children}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          className="mt-5 h-[48px] items-center justify-center self-center rounded-[14px] px-8 active:opacity-95"
          style={[{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]}
        >
          <Text className="font-button text-white">{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}