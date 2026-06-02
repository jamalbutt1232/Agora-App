import * as ImagePicker from "expo-image-picker";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

function inferMimeType(uri: string, mimeType?: string | null): string {
  const fromPicker = (mimeType ?? "").trim().toLowerCase();
  if (fromPicker === "image/jpg") return "image/jpeg";
  if (ALLOWED_MIME.has(fromPicker)) return fromPicker;

  const lower = uri.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

function fileNameForMime(mimeType: string): string {
  if (mimeType === "image/png") return `photo-${Date.now()}.png`;
  if (mimeType === "image/webp") return `photo-${Date.now()}.webp`;
  return `photo-${Date.now()}.jpg`;
}

export type PickedProfileImage = {
  /** Local preview URI (file://). */
  previewUri: string;
  fileName: string;
  mimeType: string;
  fileSize?: number;
};

/** Opens the photo library and returns metadata for presigned R2 upload. */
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
  });

  if (result.canceled || !result.assets[0]) return null;

  const asset = result.assets[0];
  const mimeType = inferMimeType(asset.uri, asset.mimeType ?? undefined);
  if (!ALLOWED_MIME.has(mimeType)) {
    throw new Error("Unsupported image type; use JPG, PNG, or WebP");
  }

  return {
    previewUri: asset.uri,
    fileName: fileNameForMime(mimeType),
    mimeType,
    fileSize: asset.fileSize,
  };
}
