import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";

type Props = {
  title: string;
  icon?: ReactNode;
  centered?: boolean;
};

/** Lavender strip title used inside `APP_CARD_SHELL` cards. */
export function CardSectionHeader({ title, icon, centered = true }: Props) {
  return (
    <View
      className={`flex-row items-center gap-2 px-4 py-3 ${centered ? "justify-center" : ""}`}
      style={{ backgroundColor: APP_SURFACE_LAVENDER }}
    >
      {icon}
      <Text
        className={`text-sm font-heading uppercase tracking-wide ${
          centered ? "text-center" : ""
        }`}
        style={{ color: APP_PRIMARY }}
      >
        {title}
      </Text>
    </View>
  );
}