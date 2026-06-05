import { apiRoutes } from "../constants/apiRoutes";
import { appConfig } from "../constants/appConfig";
import { useAuthStore } from "../store/authStore";
import { citizenProfilePictureUri } from "../utils/imageUri";

import { apiClient } from "./apiClient";

export type PresignedUploadResponse = {
  uploadUrl: string;
  key: string;
  publicUrl: string;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function requireAuthToken(): string {
  const token = useAuthStore.getState().session?.token;
  if (!token) throw new Error("Not logged in");
  return token;
}

function normalizeMimeType(fileType: string): string {
  const raw = fileType.trim().toLowerCase();
  if (raw === "image/jpg") return "image/jpeg";
  return raw;
}

/** `POST /media/presigned-upload` — returns presigned PUT URL (credentials stay on server). */
export async function requestPresignedUpload(input: {
  fileName: string;
  fileType: string;
  folder: string;
  fileSize?: number;
}): Promise<PresignedUploadResponse> {
  const token = requireAuthToken();
  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.media.presignedUpload,
    {
      fileName: input.fileName,
      fileType: normalizeMimeType(input.fileType),
      folder: input.folder,
      ...(input.fileSize != null ? { fileSize: input.fileSize } : {}),
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      validateStatus: () => true,
    },
  );

  if (status < 200 || status >= 300) {
    if (isRecord(data) && typeof data.error === "string") {
      throw new Error(data.error);
    }
    throw new Error(`Presigned upload request failed (${status})`);
  }

  if (
    !isRecord(data) ||
    typeof data.uploadUrl !== "string" ||
    typeof data.key !== "string" ||
    typeof data.publicUrl !== "string"
  ) {
    throw new Error("Unexpected presigned upload response");
  }

  return {
    uploadUrl: data.uploadUrl,
    key: data.key,
    publicUrl: data.publicUrl,
  };
}

/** Upload bytes directly to R2 with presigned PUT URL. */
export async function uploadBlobToPresignedUrl(
  uploadUrl: string,
  body: Blob,
  contentType: string,
): Promise<void> {
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": normalizeMimeType(contentType) },
    body,
  });
  if (!putRes.ok) {
    const detail = (await putRes.text().catch(() => "")).trim();
    throw new Error(
      detail
        ? `Image upload failed (${putRes.status}): ${detail.slice(0, 240)}`
        : `Image upload failed (${putRes.status})`,
    );
  }
}

export async function uploadImageViaPresignedUrl(input: {
  localUri: string;
  fileName: string;
  fileType: string;
  folder: string;
  fileSize?: number;
}): Promise<string> {
  const fileRes = await fetch(input.localUri);
  if (!fileRes.ok) {
    throw new Error("Could not read selected image");
  }
  const blob = await fileRes.blob();
  const contentType = normalizeMimeType(input.fileType);

  const presigned = await requestPresignedUpload({
    fileName: input.fileName,
    fileType: contentType,
    folder: input.folder,
    // Size check only — not bound into presigned URL (see backend r2_uploads).
    fileSize: input.fileSize ?? blob.size,
  });

  await uploadBlobToPresignedUrl(presigned.uploadUrl, blob, contentType);

  const apiBase = appConfig.apiBaseUrl.replace(/\/$/, "");
  const fromKey =
    presigned.key && apiBase
      ? `${apiBase}/media/object/${presigned.key}`
      : presigned.publicUrl;
  return citizenProfilePictureUri(fromKey) ?? fromKey;
}

/** @deprecated Use uploadBlobToPresignedUrl */
export async function uploadLocalImageToPresignedUrl(
  uploadUrl: string,
  localUri: string,
  contentType: string,
): Promise<void> {
  const fileRes = await fetch(localUri);
  if (!fileRes.ok) {
    throw new Error("Could not read selected image");
  }
  const blob = await fileRes.blob();
  await uploadBlobToPresignedUrl(uploadUrl, blob, contentType);
}
