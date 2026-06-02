import { ScrollView, View } from "react-native";

import { APP_CARD_SHELL, APP_SURFACE_LAVENDER } from "../../constants/appTheme";
import { Skeleton, SkeletonLine } from "./Skeleton";

type Props = {
  tileMinH: number;
  showFigures?: boolean;
};

export function SkeletonFigureRow() {
  return (
    <View className="mx-5 mt-5">
      <View className="mb-3 flex-row items-center justify-between">
        <SkeletonLine width="45%" height={18} />
        <Skeleton width={72} height={28} borderRadius={14} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-3 pb-1">
          {Array.from({ length: 4 }, (_, i) => (
            <View key={i} className="w-[158] overflow-hidden" style={APP_CARD_SHELL}>
              <View className="items-center px-3 pb-2 pt-3">
                <Skeleton width={64} height={64} borderRadius={32} />
              </View>
              <View className="px-3 pb-3 gap-2">
                <SkeletonLine width="80%" height={12} />
                <SkeletonLine width="55%" height={10} />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

export function SkeletonHome({ tileMinH, showFigures = true }: Props) {
  return (
    <>
      <View className="mx-5 mt-6 mb-2">
        <SkeletonLine width="40%" height={18} />
      </View>

      <View className="mx-5 mt-4 flex-row gap-3">
        <View className="flex-1 gap-3">
          <Skeleton height={tileMinH} borderRadius={14} />
          <Skeleton height={tileMinH} borderRadius={14} />
        </View>
        <View className="flex-1">
          <Skeleton height={tileMinH * 2 + 12} borderRadius={14} />
        </View>
      </View>

      <View className="mx-5 mt-3">
        <Skeleton height={Math.round(tileMinH * 0.72)} borderRadius={14} />
      </View>

      {showFigures ? <SkeletonFigureRow /> : null}

      <View className="mx-5 mt-5 overflow-hidden" style={APP_CARD_SHELL}>
        <View
          className="px-4 py-3"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <View className="items-center">
            <SkeletonLine width="50%" height={14} />
          </View>
        </View>
        {Array.from({ length: 3 }, (_, i) => (
          <View key={i} className="px-4 py-3">
            <SkeletonLine width="85%" height={14} />
            {i < 2 ? (
              <View
                className="mx-4 mt-3 h-px"
                style={{ backgroundColor: "rgba(113, 52, 176, 0.1)" }}
              />
            ) : null}
          </View>
        ))}
      </View>
    </>
  );
}
