import type { ViewStyle } from "react-native";

import { colors } from "./colors";

export type BrandOrb = {
  color: string;
  size: number;
  style: { top?: string; bottom?: string; left?: string; right?: string };
};

const PRIMARY = colors.primary;

/** Soft accent circles behind hero / auth headers. */
export const BRAND_ORBS_AUTH: BrandOrb[] = [
  { color: "#FF9F43", size: 72, style: { top: "4%", left: "-14%" } },
  { color: "#2ECC71", size: 64, style: { top: "2%", right: "-16%" } },
  { color: PRIMARY, size: 56, style: { top: "18%", right: "-12%" } },
];

export const BRAND_ORBS_HERO: BrandOrb[] = [
  { color: "#FF9F43", size: 90, style: { top: "2%", left: "-16%" } },
  { color: "#2ECC71", size: 76, style: { top: "0%", right: "-18%" } },
  { color: "#3498DB", size: 64, style: { top: "22%", left: "-10%" } },
  { color: PRIMARY, size: 80, style: { top: "20%", right: "-12%" } },
];

export const BRAND_ORBS_WELCOME: BrandOrb[] = [
  { color: "#FF9F43", size: 100, style: { top: "6%", left: "-12%" } },
  { color: "#2ECC71", size: 88, style: { top: "4%", right: "-14%" } },
  { color: "#3498DB", size: 72, style: { top: "28%", left: "-8%" } },
  { color: PRIMARY, size: 90, style: { top: "26%", right: "-10%" } },
];

export function brandTopArcStyle(height: number, opacity = 0.12): ViewStyle {
  return {
    top: 0,
    height,
    backgroundColor: `${PRIMARY}${Math.round(opacity * 255)
      .toString(16)
      .padStart(2, "0")}`,
  };
}