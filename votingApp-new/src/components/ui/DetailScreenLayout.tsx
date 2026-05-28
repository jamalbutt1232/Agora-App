import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";

import { APP_CANVAS } from "../../constants/appTheme";
import { BrandTopDecor } from "./BrandTopDecor";

type Props = {
  children: ReactNode;
  decorHeight?: number;
  paddingBottom?: number;
};

/** Themed scroll canvas for vote / detail flows. */
export function DetailScreenLayout({
  children,
  decorHeight = 72,
  paddingBottom = 40,
}: Props) {
  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{ paddingBottom }}
      showsVerticalScrollIndicator={false}
    >
      <BrandTopDecor height={decorHeight} opacity={0.1} rounded={32} />
      <View className="px-5 pt-2">{children}</View>
    </ScrollView>
  );
}