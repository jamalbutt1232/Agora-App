import { MaterialIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, Text, View, type ImageStyle, type StyleProp, type ViewStyle } from "react-native";

import { APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";
import { isRemoteImageUri } from "../../utils/imageUri";

type Props = {
  uri?: string | null;
  size: number;
  initials?: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  iconSize?: number;
};

export function AvatarImage({
  uri,
  size,
  initials,
  style,
  imageStyle,
  iconSize,
}: Props) {
  const [failed, setFailed] = useState(false);
  const remote = isRemoteImageUri(uri) && !failed;
  const label = (initials ?? "").trim().slice(0, 2).toUpperCase();

  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full"
      style={[
        {
          width: size,
          height: size,
          backgroundColor: APP_SURFACE_LAVENDER,
        },
        style,
      ]}
    >
      {remote ? (
        <Image
          source={{ uri: uri!.trim() }}
          style={[{ width: size, height: size }, imageStyle]}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : label.length > 0 ? (
        <Text
          className="font-heading"
          style={{ color: APP_PRIMARY, fontSize: Math.max(12, size * 0.34) }}
        >
          {label}
        </Text>
      ) : (
        <MaterialIcons
          name="person"
          size={iconSize ?? Math.round(size * 0.48)}
          color={APP_PRIMARY}
        />
      )}
    </View>
  );
}
