import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";

import { appConfig } from "../constants/appConfig";
import { apiRoutes } from "../constants/apiRoutes";
import { apiClient } from "./apiClient";
import { getAuthToken } from "../store/authStore";

export type PrivacyPreferences = {
  notificationsConsent: boolean;
  optOutStats: boolean;
};

export const EXPORT_POLITICIAN_ONLY_MESSAGE =
  "Data export is available for verified politicians only.";

export class PoliticianExportError extends Error {
  constructor(message = EXPORT_POLITICIAN_ONLY_MESSAGE) {
    super(message);
    this.name = "PoliticianExportError";
  }
}

export type DataExportAccount = {
  displayName?: string;
  email?: string;
  memberSince?: string;
};

export type DataExportPoliticianProfile = {
  fullName?: string;
  role?: string;
  organization?: string;
  verificationStatus?: string;
  publicFigureId?: number | null;
};

export type DataExportBallotItem = {
  id: number;
  title: string;
  status: string;
  isLive?: boolean;
  votesReceived?: { totalVotes?: number; yesVotes?: number; noVotes?: number };
};

export type DataExportBundle = {
  exportedAt: string;
  exportType?: string;
  account?: DataExportAccount;
  privacyAndNotifications?: {
    privacyConsent?: Record<string, unknown>;
    notificationPreferences?: Record<string, unknown> | null;
  };
  politicianProfile?: DataExportPoliticianProfile;
  submittedConsultations?: DataExportBallotItem[];
  submittedPolls?: DataExportBallotItem[];
  moderationHistory?: Array<Record<string, unknown>>;
  activitySummary?: Record<string, number>;
};

export type PoliticianPdfExportResult = {
  fileUri: string;
  shared: boolean;
};

const PDF_FILENAME = "agorapp-politician-export.pdf";

function devLogExport(message: string, detail?: Record<string, unknown>): void {
  if (__DEV__) {
    console.log("[ExportPdf]", message, detail ?? "");
  }
}

function isPdfBuffer(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer);
  return (
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  );
}

/** Fetch politician export PDF bytes from backend (never parses as JSON). */
export async function exportMyDataPdf(): Promise<ArrayBuffer> {
  const token = getAuthToken();
  if (!token) {
    throw new Error("Not signed in");
  }

  const params = new URLSearchParams();
  params.set("format", "pdf");

  const url = `${appConfig.apiBaseUrl}${apiRoutes.user.exportMyData}?format=pdf`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/pdf",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params.toString(),
  });

  const contentType = response.headers.get("content-type") ?? "";
  devLogExport("response received", {
    status: response.status,
    contentType,
  });

  if (response.status === 403) {
    const errorBody = await response.text();
    throw new PoliticianExportError(parseExportErrorText(errorBody, 403));
  }
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(parseExportErrorText(errorBody, response.status));
  }

  const buffer = await response.arrayBuffer();
  devLogExport("pdf bytes loaded", { byteLength: buffer.byteLength });

  if (!isPdfBuffer(buffer)) {
    throw new Error("Server did not return a valid PDF file");
  }

  return buffer;
}

function parseExportErrorText(text: string, status: number): string {
  try {
    const json = JSON.parse(text) as { error?: string };
    if (json?.error) {
      return String(json.error);
    }
  } catch {
    /* not JSON */
  }
  return status === 403
    ? EXPORT_POLITICIAN_ONLY_MESSAGE
    : `PDF export failed (${status})`;
}

async function savePdfToCache(buffer: ArrayBuffer): Promise<string> {
  const file = new File(Paths.cache, PDF_FILENAME);
  if (file.exists) {
    file.delete();
  }
  file.create({ overwrite: true });
  file.write(new Uint8Array(buffer));

  devLogExport("file saved", { fileUri: file.uri });
  return file.uri;
}

/** Download PDF, save locally, and open the system share sheet. */
export async function exportAndSharePoliticianPdf(): Promise<PoliticianPdfExportResult> {
  const buffer = await exportMyDataPdf();
  const fileUri = await savePdfToCache(buffer);

  let shared = false;
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(fileUri, {
      mimeType: "application/pdf",
      dialogTitle: "AGORApp data export",
      UTI: "com.adobe.pdf",
    });
    shared = true;
    devLogExport("share sheet opened");
  }

  return { fileUri, shared };
}

export async function exportMyData(): Promise<DataExportBundle> {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");
  const params = new URLSearchParams();
  const { data, status } = await apiClient.post(apiRoutes.user.exportMyData, params.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    validateStatus: () => true,
  });
  if (status === 403) {
    const msg =
      typeof data === "object" && data && "error" in data
        ? String((data as { error: string }).error)
        : EXPORT_POLITICIAN_ONLY_MESSAGE;
    throw new PoliticianExportError(msg);
  }
  if (status >= 400) {
    throw new Error(
      typeof data === "object" && data && "error" in data
        ? String((data as { error: string }).error)
        : "Export failed",
    );
  }
  return data as DataExportBundle;
}

export async function deleteAccount(password: string): Promise<void> {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");
  const params = new URLSearchParams();
  params.set("pass", password);
  const { data, status } = await apiClient.post(apiRoutes.user.deleteAccount, params.toString(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    validateStatus: () => true,
  });
  if (status >= 400) {
    throw new Error(
      typeof data === "object" && data && "error" in data
        ? String((data as { error: string }).error)
        : "Account deletion failed",
    );
  }
}

export async function updatePrivacyPreferences(
  prefs: Partial<PrivacyPreferences>,
): Promise<PrivacyPreferences> {
  const token = getAuthToken();
  if (!token) throw new Error("Not signed in");
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(prefs)) {
    if (v != null) params.set(k, v ? "1" : "0");
  }
  const { data, status } = await apiClient.post(
    apiRoutes.user.updatePrivacyPreferences,
    params.toString(),
    {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      validateStatus: () => true,
    },
  );
  if (status >= 400) {
    throw new Error(
      typeof data === "object" && data && "error" in data
        ? String((data as { error: string }).error)
        : "Failed to update privacy preferences",
    );
  }
  return data as PrivacyPreferences;
}
