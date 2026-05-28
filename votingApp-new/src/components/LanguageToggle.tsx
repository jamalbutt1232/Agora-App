import { MaterialIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import { useEffect } from "react";
import {
  LayoutChangeEvent,
  Platform,
  Pressable,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "../constants/colors";
import { setAppLanguage, type AppLanguage } from "../i18n/config";

type Props = {
  /**
   * `compact`: label + chips.
   * `drawer`: sliding thumb inside drawer card (flat, clipped).
   * `welcome`: globe + sliding track for onboarding landing (respects safe area).
   * `onboarding`: alias of `drawer` for backwards compatibility.
   */
  variant?: "default" | "compact" | "onboarding" | "welcome" | "drawer";
};

const PRIMARY = colors.primary;
const TRACK_PAD = 4;
const INNER_H = 40;
const OUTER_H = INNER_H + TRACK_PAD * 2;

const LABEL_FS = 14;
const LABEL_LH = LABEL_FS + 4;

const SPRING = { damping: 22, stiffness: 260, mass: 0.55 };

const segmentLabelText = (selected: boolean): TextStyle => ({
  fontSize: LABEL_FS,
  lineHeight: LABEL_LH,
  textAlign: "center",
  width: "100%",
  ...(Platform.OS === "android"
    ? { textAlignVertical: "center" as const, includeFontPadding: false }
    : {}),
  ...(selected ? { letterSpacing: 0.3 } : {}),
});

const segmentLabelWrap: ViewStyle = {
  flex: 1,
  width: "100%",
  minHeight: 0,
  justifyContent: "center",
  alignItems: "center",
  paddingHorizontal: 2,
};

function webPressableOutline(): ViewStyle | undefined {
  if (Platform.OS !== "web") return undefined;
  return {
    borderWidth: 0,
    borderColor: "transparent",
    ...({
      outlineStyle: "none",
      outlineWidth: 0,
      cursor: "pointer",
    } as object),
  } as ViewStyle;
}

type TrackProps = {
  /** Flatter chrome for drawer card / welcome inner track. */
  embedded?: boolean;
};

function SlidingLanguageTrack({ embedded = false }: TrackProps) {
  const { t, i18n } = useTranslation();
  const active: AppLanguage = i18n.resolvedLanguage?.startsWith("it")
    ? "it"
    : "en";

  const segmentW = useSharedValue(0);
  const slide = useSharedValue(active === "it" ? 0 : 1);

  useEffect(() => {
    slide.value = withSpring(active === "it" ? 0 : 1, SPRING);
  }, [active, slide]);

  async function pick(lng: AppLanguage) {
    await setAppLanguage(lng);
  }

  function onTrackLayout(e: LayoutChangeEvent) {
    const w = e.nativeEvent.layout.width;
    const inner = Math.max(0, w - TRACK_PAD * 2);
    segmentW.value = inner / 2;
  }

  const thumbStyle = useAnimatedStyle(() => {
    const seg = segmentW.value;
    const x = slide.value * seg;
    const visible = seg > 2;
    return {
      position: "absolute" as const,
      left: 0,
      top: 0,
      bottom: 0,
      width: seg,
      borderRadius: INNER_H / 2,
      opacity: visible ? 1 : 0,
      backgroundColor: "#FFFFFF",
      transform: [{ translateX: x }],
      ...(embedded
        ? {
            borderWidth: 1,
            borderColor: "rgba(113, 52, 176, 0.12)",
          }
        : {
            borderWidth: 1,
            borderColor: "rgba(113, 52, 176, 0.16)",
            ...(Platform.OS === "ios"
              ? {
                  shadowColor: PRIMARY,
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.14,
                  shadowRadius: 8,
                }
              : {}),
          }),
      ...(Platform.OS === "android" ? { elevation: embedded ? 0 : 2 } : {}),
    };
  });

  const outerChrome: ViewStyle = embedded
    ? {
        width: "100%",
        height: OUTER_H,
        padding: TRACK_PAD,
        backgroundColor: "rgba(113, 52, 176, 0.08)",
        borderWidth: 1,
        borderColor: "rgba(113, 52, 176, 0.12)",
      }
    : {
        width: "100%",
        height: OUTER_H,
        padding: TRACK_PAD,
        backgroundColor: "rgba(113, 52, 176, 0.1)",
        borderWidth: 1,
        borderColor: "rgba(113, 52, 176, 0.16)",
        ...(Platform.OS === "ios"
          ? {
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.06,
              shadowRadius: 10,
            }
          : {}),
        ...(Platform.OS === "android" ? { elevation: 2 } : {}),
      };

  return (
    <View
      className="overflow-hidden rounded-full"
      style={outerChrome}
      onLayout={onTrackLayout}
    >
      <View
        style={{
          flex: 1,
          flexDirection: "row",
          position: "relative",
          minHeight: INNER_H,
          overflow: "hidden",
          borderRadius: INNER_H / 2,
        }}
      >
        <Animated.View pointerEvents="none" style={thumbStyle} />

        {(["it", "en"] as const).map((lng) => {
          const selected = active === lng;
          return (
            <Pressable
              key={lng}
              onPress={() => void pick(lng)}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={
                lng === "it" ? t("drawer.it") : t("drawer.en")
              }
              android_ripple={
                Platform.OS === "android"
                  ? { color: "rgba(113, 52, 176, 0.08)", borderless: true }
                  : undefined
              }
              className="flex-1"
              style={({ pressed }) => {
                const base: ViewStyle = {
                  flex: 1,
                  alignSelf: "stretch",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 1,
                  backgroundColor: "transparent",
                };
                const web = webPressableOutline();
                return [base, web, pressed && selected ? { opacity: 0.9 } : null] as StyleProp<ViewStyle>;
              }}
            >
              <View style={segmentLabelWrap} pointerEvents="none">
                <Text
                  className={`font-button ${
                    selected ? "text-primary" : "text-neutral-500"
                  }`}
                  numberOfLines={1}
                  style={segmentLabelText(selected)}
                >
                  {lng === "it" ? t("drawer.it") : t("drawer.en")}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Onboarding landing: globe + sliding IT/EN in one bar below the status bar. */
function WelcomeLanguageBar() {
  const insets = useSafeAreaInsets();
  const topPad = Math.max(insets.top, Platform.OS === "android" ? 8 : 4);

  return (
    <View
      style={{
        width: "100%",
        paddingTop: topPad,
        paddingHorizontal: 20,
        paddingBottom: 10,
        zIndex: 2,
      }}
    >
      <View
        className="w-full flex-row items-center"
        style={{
          minHeight: OUTER_H + 8,
          paddingHorizontal: 10,
          paddingVertical: 4,
          gap: 10,
          borderRadius: 999,
          backgroundColor: "rgba(255,255,255,0.96)",
          borderWidth: 1,
          borderColor: "rgba(113, 52, 176, 0.14)",
          ...(Platform.OS === "ios"
            ? {
                shadowColor: PRIMARY,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.1,
                shadowRadius: 14,
              }
            : {}),
          ...(Platform.OS === "android" ? { elevation: 3 } : {}),
        }}
      >
        <View
          className="shrink-0 items-center justify-center"
          style={{
            width: OUTER_H,
            height: OUTER_H,
            borderRadius: OUTER_H / 2,
            backgroundColor: "rgba(113, 52, 176, 0.1)",
            borderWidth: 1,
            borderColor: "rgba(113, 52, 176, 0.12)",
          }}
        >
          <MaterialIcons name="language" size={22} color={PRIMARY} />
        </View>
        <View className="min-w-0 flex-1 justify-center">
          <SlidingLanguageTrack embedded />
        </View>
      </View>
    </View>
  );
}

export function LanguageToggle({ variant = "default" }: Props) {
  const { t, i18n } = useTranslation();
  const active: AppLanguage = i18n.resolvedLanguage?.startsWith("it")
    ? "it"
    : "en";

  async function pick(lng: AppLanguage) {
    await setAppLanguage(lng);
  }

  if (variant === "welcome") {
    return <WelcomeLanguageBar />;
  }

  if (variant === "drawer" || variant === "onboarding") {
    return <SlidingLanguageTrack embedded={variant === "drawer"} />;
  }

  return (
    <View
      className={
        variant === "compact"
          ? "flex-row flex-wrap items-center gap-2"
          : "gap-2 px-1"
      }
    >
      <Text className="font-body text-sm text-neutral-600">
        {t("drawer.language")}
      </Text>
      <View className="flex-row gap-2">
        <Pressable
          onPress={() => void pick("it")}
          className={`rounded-xl px-3.5 py-2 ${active === "it" ? "bg-primary" : "bg-neutral-200"}`}
          style={webPressableOutline()}
          accessibilityRole="button"
          accessibilityState={{ selected: active === "it" }}
        >
          <Text
            className={`font-button text-sm ${active === "it" ? "text-white" : "text-neutral-800"}`}
          >
            {t("drawer.it")}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => void pick("en")}
          className={`rounded-xl px-3.5 py-2 ${active === "en" ? "bg-primary" : "bg-neutral-200"}`}
          style={webPressableOutline()}
          accessibilityRole="button"
          accessibilityState={{ selected: active === "en" }}
        >
          <Text
            className={`font-button text-sm ${active === "en" ? "text-white" : "text-neutral-800"}`}
          >
            {t("drawer.en")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
