import { MaterialIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { View } from "react-native";

import { APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

type Props = {
  name: IconName;
  size?: number;
  /** Circle diameter */
  diameter?: number;
  tint?: string;
  backgroundColor?: string;
};

export function IconBadge({
  name,
  size = 24,
  diameter = 44,
  tint = APP_PRIMARY,
  backgroundColor = APP_SURFACE_LAVENDER,
}: Props) {
  return (
    <View
      className="items-center justify-center rounded-full"
      style={{
        width: diameter,
        height: diameter,
        backgroundColor,
      }}
    >
      <MaterialIcons name={name} size={size} color={tint} />
    </View>
  );
}