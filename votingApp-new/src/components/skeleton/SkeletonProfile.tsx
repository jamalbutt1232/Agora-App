import { View } from "react-native";

import { APP_CARD_SHELL, APP_SURFACE_LAVENDER } from "../../constants/appTheme";
import { Skeleton, SkeletonCircle, SkeletonLine } from "./Skeleton";

type Props = {
  infoRows?: number;
  showHeader?: boolean;
};

export function SkeletonProfile({ infoRows = 5, showHeader = true }: Props) {
  return (
    <View className="mx-5 mt-4" style={APP_CARD_SHELL}>
      {showHeader ? (
        <View className="items-center px-4 pb-2 pt-6">
          <SkeletonCircle size={88} />
          <View className="mt-4 gap-2">
            <SkeletonLine width={160} height={20} />
            <Skeleton width={40} height={3} borderRadius={2} />
          </View>
        </View>
      ) : null}
      <View
        className="gap-2 px-4 pb-4 pt-3"
        style={
          showHeader
            ? { borderTopWidth: 1, borderColor: "rgba(113, 52, 176, 0.08)" }
            : undefined
        }
      >
        {Array.from({ length: infoRows }, (_, i) => (
          <View
            key={i}
            className="flex-row items-center rounded-[12px] px-3 py-3"
            style={{ backgroundColor: APP_SURFACE_LAVENDER }}
          >
            <SkeletonLine width={72} height={12} />
            <View className="ml-3 min-w-0 flex-1">
              <SkeletonLine width={`${55 + (i % 3) * 12}%`} height={14} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
