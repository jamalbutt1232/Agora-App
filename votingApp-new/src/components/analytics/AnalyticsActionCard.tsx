import { MaterialIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";

import { APP_CARD_SHELL, APP_INK_MUTED, APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

type Props = {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
};

export function AnalyticsActionCard({ icon, title, description, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      className="mb-3 flex-row items-start gap-3 p-4 active:opacity-90"
      style={APP_CARD_SHELL}
    >
      <View
        className="h-11 w-11 shrink-0 items-center justify-center rounded-full"
        style={{ backgroundColor: APP_SURFACE_LAVENDER }}
      >
        <MaterialIcons name={icon} size={24} color={APP_PRIMARY} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-heading text-[16px] text-neutral-900">{title}</Text>
        <Text className="mt-1 text-sm leading-5" style={{ color: APP_INK_MUTED }}>
          {description}
        </Text>
      </View>
      <MaterialIcons name="chevron-right" size={24} color={APP_PRIMARY} style={{ marginTop: 4 }} />
    </Pressable>
  );
}
