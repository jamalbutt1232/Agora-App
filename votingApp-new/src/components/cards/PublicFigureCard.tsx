import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import {
  APP_CARD_SHELL,
  APP_INK_MUTED,
  APP_PRIMARY,
  APP_SURFACE_LAVENDER,
} from "../../constants/appTheme";
import { AvatarImage } from "../common/AvatarImage";

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

type VoteFlags = {
  isLiked?: boolean;
  isDisliked?: boolean;
};

type CompactProps = VoteFlags & {
  variant: "compact";
  name: string;
  designation?: string | null;
  picture?: string | null;
  onPress: () => void;
};

type RowProps = VoteFlags & {
  variant: "row";
  name: string;
  designation?: string | null;
  picture?: string | null;
  onPress: () => void;
};

export type PublicFigureCardProps = CompactProps | RowProps;

export function PublicFigureCard(props: PublicFigureCardProps) {
  const { name, designation, picture, onPress, isLiked, isDisliked } = props;
  const initials = initialsFromName(name);

  if (props.variant === "compact") {
    return (
      <Pressable
        onPress={onPress}
        className="w-[158] overflow-hidden active:opacity-90"
        style={APP_CARD_SHELL}
      >
        <View
          className="items-center px-3 pb-2 pt-3"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <AvatarImage
            uri={picture}
            size={64}
            initials={initials}
            iconSize={28}
            style={{
              backgroundColor: "#FFFFFF",
              borderWidth: 2,
              borderColor: `${APP_PRIMARY}22`,
            }}
          />
        </View>
        <View className="px-3 pb-3 pt-2">
          <Text
            numberOfLines={2}
            className="text-center font-button text-sm text-neutral-900"
          >
            {name}
          </Text>
          {designation ? (
            <Text
              numberOfLines={1}
              className="mt-1 text-center text-xs"
              style={{ color: APP_INK_MUTED }}
            >
              {designation}
            </Text>
          ) : null}
          <View className="mt-2 min-h-[20px] flex-row items-center justify-center gap-2">
            {isLiked ? (
              <MaterialIcons name="thumb-up" size={18} color={APP_PRIMARY} />
            ) : null}
            {isDisliked ? (
              <MaterialIcons name="thumb-down" size={18} color="#b91c1c" />
            ) : null}
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center px-3 py-3.5 active:opacity-90"
      style={APP_CARD_SHELL}
    >
      <AvatarImage
        uri={picture}
        size={56}
        initials={initials}
        iconSize={26}
        style={{
          marginRight: 12,
          backgroundColor: APP_SURFACE_LAVENDER,
          borderWidth: 1,
          borderColor: `${APP_PRIMARY}18`,
        }}
      />
      <View className="min-w-0 flex-1">
        <Text className="font-heading text-[16px] text-neutral-900">{name}</Text>
        {designation ? (
          <Text
            className="mt-0.5 text-sm"
            style={{ color: APP_INK_MUTED }}
            numberOfLines={1}
          >
            {designation}
          </Text>
        ) : null}
        <View className="mt-1.5 min-h-[20px] flex-row items-center gap-2">
          {isLiked ? (
            <MaterialIcons name="thumb-up" size={16} color={APP_PRIMARY} />
          ) : null}
          {isDisliked ? (
            <MaterialIcons name="thumb-down" size={16} color="#b91c1c" />
          ) : null}
        </View>
      </View>
      <MaterialIcons name="chevron-right" size={24} color={APP_PRIMARY} />
    </Pressable>
  );
}
