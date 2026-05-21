import { View } from "react-native";

import { APP_CARD_SHELL } from "../../constants/appTheme";
import { Skeleton, SkeletonLine } from "./Skeleton";

type Props = {
  lines?: number;
  showAvatar?: boolean;
  className?: string;
  style?: import("react-native").StyleProp<import("react-native").ViewStyle>;
};

export function SkeletonCard({
  lines = 2,
  showAvatar = false,
  className = "mx-4 mb-3 px-3 py-3.5",
  style,
}: Props) {
  return (
    <View className={className} style={[APP_CARD_SHELL, style]}>
      <View className="flex-row items-center">
        {showAvatar ? (
          <Skeleton width={44} height={44} borderRadius={22} className="mr-3" />
        ) : null}
        <View className="min-w-0 flex-1 gap-2">
          <SkeletonLine width="72%" height={16} />
          {lines > 1 ? <SkeletonLine width="48%" height={12} /> : null}
          {lines > 2 ? <SkeletonLine width="36%" height={12} /> : null}
        </View>
      </View>
    </View>
  );
}
