import type { ViewStyle } from "react-native";

import { colors } from "./colors";

export const APP_CANVAS = "#F5F2FA";
export const APP_PRIMARY = colors.primary;
export const APP_INK_MUTED = "#5A5A5A";
export const APP_SURFACE_LAVENDER = "#EDE4F7";
export const APP_CARD_BORDER = "rgba(113, 52, 176, 0.22)";

export const APP_CARD_SHADOW: ViewStyle = {
  shadowColor: APP_PRIMARY,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.1,
  shadowRadius: 10,
  elevation: 3,
};

export const APP_CARD_SHELL: ViewStyle = {
  borderWidth: 1,
  borderColor: APP_CARD_BORDER,
  borderRadius: 14,
  backgroundColor: "#FFFFFF",
  ...APP_CARD_SHADOW,
};

export const APP_CTA_SHADOW: ViewStyle = {
  shadowColor: APP_PRIMARY,
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.28,
  shadowRadius: 10,
  elevation: 5,
};
