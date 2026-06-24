import { MaterialIcons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

import { APP_CARD_SHELL, APP_INK_MUTED, APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";

type Props = {
  name: string;
  voteCount?: number;
  sharePercent?: number | null;
  hidden?: boolean;
  privacyLabel: string;
  votesLabel: string;
  drillable?: boolean;
  onPress?: () => void;
};

export function MapRegionCard({
  name,
  voteCount,
  sharePercent,
  hidden,
  privacyLabel,
  votesLabel,
  drillable = false,
  onPress,
}: Props) {
  if (hidden) {
    return (
      <View className="mb-2 flex-row items-start gap-3 p-4" style={APP_CARD_SHELL}>
        <View
          className="h-10 w-10 items-center justify-center rounded-full"
          style={{ backgroundColor: APP_SURFACE_LAVENDER }}
        >
          <MaterialIcons name="lock" size={20} color={APP_INK_MUTED} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="font-medium text-neutral-800">{name}</Text>
          <Text className="mt-1 text-xs leading-5" style={{ color: APP_INK_MUTED }}>
            {privacyLabel}
          </Text>
        </View>
      </View>
    );
  }

  const body = (
    <View className="mb-2 flex-row items-center gap-3 p-4" style={APP_CARD_SHELL}>
      <View
        className="h-10 w-10 items-center justify-center rounded-full"
        style={{ backgroundColor: APP_SURFACE_LAVENDER }}
      >
        <MaterialIcons name="place" size={20} color={APP_PRIMARY} />
      </View>
      <View className="min-w-0 flex-1">
        <Text className="font-heading text-[15px] text-neutral-900">{name}</Text>
        <Text className="mt-1 text-sm" style={{ color: APP_INK_MUTED }}>
          {votesLabel}
          {sharePercent != null ? ` · ${sharePercent}%` : ""}
        </Text>
      </View>
      {drillable ? (
        <MaterialIcons name="chevron-right" size={24} color={APP_PRIMARY} />
      ) : null}
    </View>
  );

  if (drillable && onPress) {
    return (
      <Pressable onPress={onPress} className="active:opacity-90">
        {body}
      </Pressable>
    );
  }

  return body;
}
