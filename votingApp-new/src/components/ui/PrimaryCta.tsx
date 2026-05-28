import { MaterialIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, Text } from "react-native";

import { APP_CTA_SHADOW, APP_PRIMARY } from "../../constants/appTheme";

type IconName = ComponentProps<typeof MaterialIcons>["name"];

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  icon?: IconName;
  variant?: "solid" | "outline";
  className?: string;
};

export function PrimaryCta({
  label,
  onPress,
  disabled,
  loading,
  icon,
  variant = "solid",
  className = "h-[54px] w-full",
}: Props) {
  const isSolid = variant === "solid";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className={`flex-row items-center justify-center rounded-[14px] active:opacity-95 ${className} ${
        isSolid ? "" : "border-2"
      }`}
      style={[
        isSolid
          ? [{ backgroundColor: APP_PRIMARY }, APP_CTA_SHADOW]
          : { borderColor: APP_PRIMARY, backgroundColor: "transparent" },
        (disabled || loading) && { opacity: 0.55 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isSolid ? "#fff" : APP_PRIMARY} />
      ) : (
        <>
          {icon ? (
            <MaterialIcons
              name={icon}
              size={22}
              color={isSolid ? "#fff" : APP_PRIMARY}
            />
          ) : null}
          <Text
            className={`font-button text-base ${icon ? "ml-2" : ""} ${
              isSolid ? "text-white" : ""
            }`}
            style={!isSolid ? { color: APP_PRIMARY } : undefined}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}