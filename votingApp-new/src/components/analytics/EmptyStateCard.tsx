import { MaterialIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Text, View } from "react-native";

import { APP_CARD_SHELL, APP_INK_MUTED, APP_PRIMARY } from "../../constants/appTheme";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

type Props = {
  icon?: IconName;
  title: string;
  message?: string;
};

export function EmptyStateCard({ icon = "insights", title, message }: Props) {
  return (
    <View className="items-center px-4 py-8" style={APP_CARD_SHELL}>
      <View
        className="mb-3 h-12 w-12 items-center justify-center rounded-full"
        style={{ backgroundColor: "rgba(113, 52, 176, 0.1)" }}
      >
        <MaterialIcons name={icon} size={26} color={APP_PRIMARY} />
      </View>
      <Text className="text-center font-heading text-base text-neutral-900">{title}</Text>
      {message ? (
        <Text className="mt-2 text-center text-sm leading-5" style={{ color: APP_INK_MUTED }}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}
