import { useHeaderHeight } from "@react-navigation/elements";
import type { ReactNode } from "react";
import { Platform, type ScrollViewProps, type StyleProp, type ViewStyle } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-aware-scroll-view";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  scrollStyle?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Account for a visible native stack header when scrolling to focused inputs. */
  stackHeaderOffset?: boolean;
  showsVerticalScrollIndicator?: boolean;
  extraBottomPadding?: number;
  scrollProps?: Omit<
    ScrollViewProps,
    | "children"
    | "contentContainerStyle"
    | "style"
    | "keyboardShouldPersistTaps"
    | "keyboardDismissMode"
  >;
};

/**
 * Scrolls focused inputs above the keyboard (login, signup, profile forms).
 * Pure-JS `react-native-keyboard-aware-scroll-view` — no extra native CMake (Windows-safe).
 */
export function KeyboardAwareForm({
  children,
  style,
  scrollStyle,
  contentContainerStyle,
  stackHeaderOffset = false,
  showsVerticalScrollIndicator = false,
  extraBottomPadding = 60,
  scrollProps,
}: Props) {
  const insets = useSafeAreaInsets();
  const headerHeight = useHeaderHeight();

  const extraScrollHeight = insets.bottom + extraBottomPadding;
  const keyboardOpeningTime = Platform.OS === "ios" ? 0 : 250;

  return (
    <KeyboardAwareScrollView
      style={[{ flex: 1 }, style, scrollStyle]}
      contentContainerStyle={[{ flexGrow: 1 }, contentContainerStyle]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
      showsVerticalScrollIndicator={showsVerticalScrollIndicator}
      enableOnAndroid
      enableAutomaticScroll
      extraScrollHeight={extraScrollHeight}
      extraHeight={stackHeaderOffset ? headerHeight : insets.top}
      keyboardOpeningTime={keyboardOpeningTime}
      {...scrollProps}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}
