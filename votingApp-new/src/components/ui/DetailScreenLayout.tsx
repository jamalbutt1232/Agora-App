import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { APP_CANVAS } from "../../constants/appTheme";
import { BrandTopDecor } from "./BrandTopDecor";

type Props = {
  children: ReactNode;
  decorHeight?: number;
  /** Extra bottom padding above the system nav / tab bar safe area. */
  paddingBottom?: number;
};

/** Themed scroll canvas for vote / detail flows. */
export function DetailScreenLayout({
  children,
  decorHeight = 72,
  paddingBottom = 40,
}: Props) {
  const insets = useSafeAreaInsets();
  const bottomPad = paddingBottom + Math.max(insets.bottom, 0);

  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ paddingBottom: bottomPad }}
      showsVerticalScrollIndicator={false}
    >
      <BrandTopDecor height={decorHeight} opacity={0.1} rounded={32} />
      <View className="px-5 pt-2">{children}</View>
    </ScrollView>
  );
}