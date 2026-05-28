import { Text, TextInput, type StyleProp, type TextStyle } from "react-native";

/** Loaded via `useAppFonts` — keys must match `@expo-google-fonts/ibm-plex-sans`. */
export const fontFamily = {
  body: "IBMPlexSans_400Regular",
  button: "IBMPlexSans_500Medium",
  heading: "IBMPlexSans_600SemiBold",
} as const;

function withBodyFont(style?: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const base = { fontFamily: fontFamily.body };
  if (!style) return base;
  return Array.isArray(style) ? [base, ...style] : [base, style];
}

/** Default body font for plain `Text` / `TextInput` without a Tailwind class. */
export function applyDefaultTypography() {
  Text.defaultProps = {
    ...Text.defaultProps,
    style: withBodyFont(Text.defaultProps?.style as StyleProp<TextStyle>),
  };
  TextInput.defaultProps = {
    ...TextInput.defaultProps,
    style: withBodyFont(TextInput.defaultProps?.style as StyleProp<TextStyle>),
  };
}
