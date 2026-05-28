import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";

import { colors } from "../../constants/colors";

type Props = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: "primary" | "outline";
  children?: ReactNode;
};

export function Button({
  title,
  onPress,
  disabled,
  loading,
  variant = "primary",
  children,
}: Props) {
  const isPrimary = variant === "primary";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className={`items-center rounded-full px-6 py-4 ${
        isPrimary ? "" : "border-2 border-primary bg-transparent"
      }`}
      style={isPrimary ? { backgroundColor: colors.primary } : undefined}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <>
          <Text
            className={`font-button text-lg ${isPrimary ? "text-white" : ""}`}
            style={!isPrimary ? { color: colors.primary } : undefined}
          >
            {title}
          </Text>
          {children}
        </>
      )}
    </Pressable>
  );
}
