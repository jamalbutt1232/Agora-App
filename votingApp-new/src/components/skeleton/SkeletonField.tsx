import { View } from "react-native";

import { Skeleton } from "./Skeleton";

type Props = {
  height?: number;
  className?: string;
};

/** Picker / input row placeholder for province & city loading. */
export function SkeletonField({ height = 52, className = "w-full" }: Props) {
  return (
    <View className={className}>
      <Skeleton width="100%" height={height} borderRadius={14} />
    </View>
  );
}
