import { useEffect } from "react";
import { ActivityIndicator, Image, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "../../constants/colors";

const LOGO_ICON = require("../../assets/logos/logo-icon.png");

const CANVAS = "#F5F2FA";
const PRIMARY = colors.primary;

/** Logo palette — matches the four figures in the icon. */
const ORBS: {
  color: string;
  size: number;
  style: { top?: string; bottom?: string; left?: string; right?: string };
}[] = [
  { color: "#FF9F43", size: 140, style: { top: "12%", left: "-8%" } },
  { color: "#2ECC71", size: 120, style: { top: "8%", right: "-10%" } },
  { color: "#3498DB", size: 110, style: { bottom: "18%", left: "-6%" } },
  { color: PRIMARY, size: 130, style: { bottom: "14%", right: "-8%" } },
];

function BrandOrb({
  color,
  size,
  style,
}: {
  color: string;
  size: number;
  style: object;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        style,
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity: 0.14,
        },
      ]}
    />
  );
}

/** Brief branded loader while session hydrates — UI only, no logic change. */
export function SplashScreen() {
  const { width, height } = useWindowDimensions();
  const logoSize = Math.min(width * 0.72, 280);
  const topWash = Math.min(height * 0.42, 340);

  const pulse = useSharedValue(1);
  const fade = useSharedValue(0);

  useEffect(() => {
    fade.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) });
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.04, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
      false,
    );
  }, [fade, pulse]);

  const logoAnimStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ scale: pulse.value }],
  }));

  const textAnimStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateY: (1 - fade.value) * 12 }],
  }));

  return (
    <SafeAreaView className="flex-1" style={{ backgroundColor: CANVAS }}>
      {ORBS.map((orb, idx) => (
        <BrandOrb key={idx} color={orb.color} size={orb.size} style={orb.style} />
      ))}

      <View
        pointerEvents="none"
        className="absolute left-0 right-0 rounded-b-[52px]"
        style={{
          top: 0,
          height: topWash,
          backgroundColor: `${PRIMARY}18`,
        }}
      />

      <View
        pointerEvents="none"
        className="absolute bottom-0 left-0 right-0 h-32"
        style={{ backgroundColor: `${PRIMARY}08` }}
      />

      <View className="flex-1 items-center justify-center px-10">
        <Animated.View style={logoAnimStyle} className="items-center">
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: logoSize + 48,
              height: logoSize + 48,
              borderRadius: (logoSize + 48) / 2,
              borderWidth: 2,
              borderColor: `${PRIMARY}20`,
            }}
          />
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              width: logoSize + 24,
              height: logoSize + 24,
              borderRadius: (logoSize + 24) / 2,
              borderWidth: 1,
              borderColor: `${PRIMARY}12`,
            }}
          />
          <Image
            source={LOGO_ICON}
            style={{
              width: logoSize,
              height: logoSize,
              backgroundColor: "transparent",
            }}
            resizeMode="contain"
            accessibilityLabel="AGORApp"
          />
        </Animated.View>

        <Animated.View style={textAnimStyle} className="mt-6 items-center">
          <Text
            className="font-heading"
            style={{
              color: PRIMARY,
              fontSize: 34,
              letterSpacing: -0.8,
            }}
          >
            AGORApp&apos;
          </Text>
          <View
            className="mt-3 h-1 rounded-full"
            style={{
              width: 48,
              backgroundColor: PRIMARY,
              opacity: 0.35,
            }}
          />
        </Animated.View>

        <View
          className="mt-10 flex-row items-center rounded-full px-5 py-3"
          style={{
            backgroundColor: "rgba(255,255,255,0.72)",
            borderWidth: 1,
            borderColor: `${PRIMARY}14`,
          }}
        >
          <ActivityIndicator size="small" color={PRIMARY} />
          <View className="ml-3 flex-row gap-1.5">
            {[0, 1, 2].map((i) => (
              <View
                key={i}
                className="rounded-full"
                style={{
                  width: 6,
                  height: 6,
                  backgroundColor: PRIMARY,
                  opacity: 0.35 + i * 0.25,
                }}
              />
            ))}
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
