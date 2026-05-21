import { View } from "react-native";

import { APP_CARD_SHELL, APP_SURFACE_LAVENDER } from "../../constants/appTheme";
import { Skeleton, SkeletonCircle, SkeletonLine } from "./Skeleton";

type Props = {
  sections?: number;
};

export function SkeletonVoteCard({ sections = 3 }: Props) {
  return (
    <View className="px-4 pb-6">
      <View className="mb-4 overflow-hidden" style={APP_CARD_SHELL}>
        <View
          className="items-center px-4 pb-4 pt-5"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <SkeletonCircle size={72} />
        </View>
        <View className="items-center gap-2 px-4 pb-4 pt-3">
          <SkeletonLine width="60%" height={22} />
          <SkeletonLine width="40%" height={14} />
          <Skeleton width={40} height={3} borderRadius={2} />
        </View>
      </View>

      <View className="mb-4 overflow-hidden px-3 py-3" style={APP_CARD_SHELL}>
        <SkeletonLine width="50%" height={14} />
        <View className="mt-3 gap-2.5">
          <Skeleton height={48} borderRadius={12} />
          <Skeleton height={48} borderRadius={12} />
        </View>
      </View>

      {Array.from({ length: Math.max(0, sections - 2) }, (_, i) => (
        <View
          key={i}
          className="mb-4 overflow-hidden px-3 py-4"
          style={APP_CARD_SHELL}
        >
          <SkeletonLine width="45%" height={14} />
          <Skeleton height={120} borderRadius={12} className="mt-3" />
        </View>
      ))}
    </View>
  );
}
