import { ScrollView, View } from "react-native";

import { APP_CANVAS } from "../../constants/appTheme";
import { SkeletonCard } from "./SkeletonCard";

type Props = {
  count?: number;
  showAvatar?: boolean;
  lines?: number;
  withPadding?: boolean;
};

export function SkeletonList({
  count = 6,
  showAvatar = true,
  lines = 2,
  withPadding = true,
}: Props) {
  return (
    <ScrollView
      className="flex-1"
      style={{ backgroundColor: APP_CANVAS }}
      contentContainerStyle={{
        paddingTop: withPadding ? 12 : 0,
        paddingBottom: 24,
      }}
      showsVerticalScrollIndicator={false}
    >
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard
          key={i}
          showAvatar={showAvatar}
          lines={lines}
        />
      ))}
    </ScrollView>
  );
}
