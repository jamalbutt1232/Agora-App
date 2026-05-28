import { useEffect, useRef, type ReactNode } from "react";
import { Animated, Easing, View, type StyleProp, type ViewStyle } from "react-native";

import { SKELETON_BASE } from "./skeletonTheme";

type Props = {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
};

function usePulseOpacity() {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return opacity;
}

export function Skeleton({
  width = "100%",
  height = 14,
  borderRadius = 8,
  className,
  style,
}: Props) {
  const pulse = usePulseOpacity();

  return (
    <Animated.View
      className={className}
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: SKELETON_BASE,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
}

export function SkeletonCircle({ size = 48 }: { size?: number }) {
  return <Skeleton width={size} height={size} borderRadius={size / 2} />;
}

export function SkeletonLine({
  width = "100%",
  height = 14,
}: {
  width?: number | `${number}%`;
  height?: number;
}) {
  return <Skeleton width={width} height={height} borderRadius={6} />;
}

type GroupProps = {
  children: ReactNode;
  className?: string;
  style?: StyleProp<ViewStyle>;
};

export function SkeletonGroup({ children, className, style }: GroupProps) {
  return (
    <View className={className} style={style}>
      {children}
    </View>
  );
}
