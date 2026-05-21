import { View, type ViewStyle } from "react-native";

import { BRAND_ORBS_HERO, type BrandOrb } from "../../constants/brandDecor";
import { colors } from "../../constants/colors";

type Props = {
  height: number;
  orbs?: BrandOrb[];
  opacity?: number;
  rounded?: number;
  className?: string;
};

/** Lavender top arc with optional brand orbs (pointerEvents none). */
export function BrandTopDecor({
  height,
  orbs = BRAND_ORBS_HERO,
  opacity = 0.08,
  rounded = 44,
  className,
}: Props) {
  const primary = colors.primary;
  const bgAlpha = Math.round(opacity * 255)
    .toString(16)
    .padStart(2, "0");

  return (
    <View
      pointerEvents="none"
      className={`absolute left-0 right-0 overflow-hidden ${className ?? ""}`}
      style={{
        top: 0,
        height,
        borderBottomLeftRadius: rounded,
        borderBottomRightRadius: rounded,
        backgroundColor: `${primary}${bgAlpha}`,
      }}
    >
      {orbs.map((orb, idx) => (
        <View
          key={idx}
          style={{
            position: "absolute",
            width: orb.size,
            height: orb.size,
            borderRadius: orb.size / 2,
            backgroundColor: orb.color,
            opacity: 0.12,
            ...(orb.style as ViewStyle),
          }}
        />
      ))}
    </View>
  );
}