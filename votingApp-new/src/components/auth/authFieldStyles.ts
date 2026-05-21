import { Platform, type ViewStyle } from "react-native";

import { colors } from "../../constants/colors";

/** Matches auth inputs (`rounded-[14px]`). */
export const AUTH_FIELD_RADIUS = 14;
/** Outer focus ring = field radius + ring padding. */
export const AUTH_FIELD_RING_RADIUS = 16;

export const AUTH_BORDER_DEFAULT = "rgba(113, 52, 176, 0.22)";
export const AUTH_BORDER_FOCUS = colors.primary;
export const AUTH_BORDER_ERROR = "#DC2626";

/** Soft purple halo behind the field when focused (rounded). */
export const AUTH_FOCUS_RING_BG = "rgba(113, 52, 176, 0.2)";

const focusGlow: ViewStyle = Platform.select({
  web: {
    boxShadow: "0 0 0 2px rgba(113, 52, 176, 0.28)",
  },
  default: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
}) as ViewStyle;

export function authFieldBorderColor(
  hasError: boolean,
  focused: boolean,
): string {
  if (hasError) return AUTH_BORDER_ERROR;
  if (focused) return AUTH_BORDER_FOCUS;
  return AUTH_BORDER_DEFAULT;
}

export function authFieldShellStyle(
  hasError: boolean,
  focused: boolean,
): ViewStyle {
  const isFocused = focused && !hasError;

  return {
    borderRadius: AUTH_FIELD_RADIUS,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
    borderWidth: isFocused || hasError ? 2 : 1,
    borderColor: authFieldBorderColor(hasError, focused),
    ...(isFocused ? focusGlow : null),
  };
}

/** Rounded purple ring wrapper — same shape as the field, slightly larger. */
export function authFieldFocusRingStyle(active: boolean): ViewStyle | null {
  if (!active) return null;
  return {
    borderRadius: AUTH_FIELD_RING_RADIUS,
    padding: 2,
    backgroundColor: AUTH_FOCUS_RING_BG,
  };
}

/** Prevents Android underline and web square focus ring from breaking rounded shell. */
export const authTextInputFocusProps = {
  underlineColorAndroid: "transparent" as const,
  ...(Platform.OS === "web"
    ? ({ outlineStyle: "none", outlineWidth: 0 } as const)
    : {}),
};
