import * as ImagePicker from "expo-image-picker";

import { normalizeBase64Payload } from "./imageUri";

export type PickedProfileImage = {
  /** Local preview URI (file:// or data:). */
  previewUri: string;
  /** Raw base64 for `POST /user/changeDetails` `picture` field. */
  base64: string;
};

/** Opens the photo library and returns base64 + preview, or null if cancelled. */
export async function pickProfileImageFromLibrary(): Promise<PickedProfileImage | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) {
    throw new Error("Photo library permission denied");
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.85,
    base64: true,
  });

  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const base64 = normalizeBase64Payload(asset.base64 ?? undefined);
  if (!base64) {
    throw new Error("Could not read image data");
  }

  return {
    previewUri: asset.uri,
    base64,
  };
}
