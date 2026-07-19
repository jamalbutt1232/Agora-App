import { MaterialIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Image,
  View,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { APP_PRIMARY, APP_SURFACE_LAVENDER } from "../../constants/appTheme";
import { isDisplayableImageUri } from "../../utils/imageUri";

/** Male silhouette — brand lavender. */
const AVATAR_BG_MALE = APP_SURFACE_LAVENDER;
const AVATAR_ICON_MALE = APP_PRIMARY;

/** Female silhouette — soft rose in the Agorà palette. */
const AVATAR_BG_FEMALE = "#F3D4E8";
const AVATAR_ICON_FEMALE = "#B04A8A";

/** Unknown / unspecified — neutral cool gray (distinct from both). */
const AVATAR_BG_UNKNOWN = "#E6E8EE";
const AVATAR_ICON_UNKNOWN = "#6B7280";

type GenderHint = "m" | "f" | "u" | string | null | undefined;

type Props = {
  uri?: string | null;
  size: number;
  /** @deprecated Prefer silhouette; kept for call-site compatibility. */
  initials?: string;
  /** Optional gender for brand-toned silhouette backgrounds. */
  gender?: GenderHint;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  iconSize?: number;
};

function normalizeGender(gender: GenderHint): "m" | "f" | "u" {
  const g = String(gender ?? "").trim().toLowerCase();
  if (g === "f" || g === "female" || g === "donna") return "f";
  if (g === "m" || g === "male" || g === "uomo") return "m";
  return "u";
}

export function avatarToneForGender(gender: GenderHint): {
  backgroundColor: string;
  iconColor: string;
} {
  const key = normalizeGender(gender);
  if (key === "f") {
    return { backgroundColor: AVATAR_BG_FEMALE, iconColor: AVATAR_ICON_FEMALE };
  }
  if (key === "m") {
    return { backgroundColor: AVATAR_BG_MALE, iconColor: AVATAR_ICON_MALE };
  }
  return { backgroundColor: AVATAR_BG_UNKNOWN, iconColor: AVATAR_ICON_UNKNOWN };
}

export function AvatarImage({
  uri,
  size,
  gender,
  style,
  imageStyle,
  iconSize,
}: Props) {
  const [failed, setFailed] = useState(false);
  const trimmedUri = (uri ?? "").trim();

  useEffect(() => {
    setFailed(false);
  }, [trimmedUri]);

  const showImage = isDisplayableImageUri(trimmedUri) && !failed;
  const tone = avatarToneForGender(gender);

  return (
    <View
      className="items-center justify-center overflow-hidden rounded-full"
      style={[
        {
          width: size,
          height: size,
        },
        style,
        // Gender tone must win over call-site backgroundColor overrides
        // so male / female / unknown variants are visible.
        { backgroundColor: tone.backgroundColor },
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri: trimmedUri }}
          style={[{ width: size, height: size }, imageStyle]}
          resizeMode="cover"
          onError={() => setFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <MaterialIcons
          name="person-outline"
          size={iconSize ?? Math.round(size * 0.52)}
          color={tone.iconColor}
        />
      )}
    </View>
  );
}
