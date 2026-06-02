import { apiClient } from "./apiClient";
import { apiRoutes } from "../constants/apiRoutes";

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export type ChangeDetailsResult = {
  picture?: string | null;
};

/** `POST /user/changeDetails` — Flutter `Auth.editProfile` (same form fields). */
export async function citizenChangeDetails(input: {
  uName: string;
  email: string;
  gender: string;
  cID: string;
  age: string;
  /** Optional public URL from R2 presigned upload, or legacy base64 (deprecated). */
  picture?: string | null;
}): Promise<ChangeDetailsResult> {
  const body = new URLSearchParams();
  body.set("uName", input.uName.trim());
  body.set("email", input.email.trim());
  body.set("gender", input.gender);
  body.set("cID", input.cID.trim());
  body.set("age", input.age.trim());
  if (input.picture?.trim()) {
    body.set("picture", input.picture.trim());
  }

  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.user.changeDetails,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );

  if (status !== 200) {
    if (isRecord(data) && typeof data.error === "string") {
      throw new Error(data.error);
    }
    throw new Error(`Request failed (${status})`);
  }
  if (isRecord(data) && data.error != null) {
    throw new Error(
      typeof data.error === "string" ? data.error : JSON.stringify(data.error),
    );
  }
  const pic =
    isRecord(data) && typeof data.picture === "string"
      ? data.picture.trim() || null
      : null;
  return { picture: pic };
}
