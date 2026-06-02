import { apiRoutes } from "../constants/apiRoutes";
import { useAuthStore } from "../store/authStore";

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
      fileType: input.fileType,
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

/** Upload picked image bytes directly to R2 with presigned PUT URL. */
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
  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: blob,
  });
  if (!putRes.ok) {
    throw new Error(`Image upload failed (${putRes.status})`);
  }
}

export async function uploadImageViaPresignedUrl(input: {
  localUri: string;
  fileName: string;
  fileType: string;
  folder: string;
  fileSize?: number;
}): Promise<string> {
  const presigned = await requestPresignedUpload({
    fileName: input.fileName,
    fileType: input.fileType,
    folder: input.folder,
    fileSize: input.fileSize,
  });
  await uploadLocalImageToPresignedUrl(
    presigned.uploadUrl,
    input.localUri,
    input.fileType,
  );
  return presigned.publicUrl;
}
