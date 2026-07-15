import { apiClient } from "./apiClient";
import { apiRoutes } from "../constants/apiRoutes";
import {
  LOGIN_FAILED_MESSAGE,
  PASSWORD_RESET_NOT_FOUND_MESSAGE,
} from "../constants/authMessages";

export type CitizenLoginSuccess = {
  token: string;
  uName: string;
  gender: string;
  cityID: number | string;
  age: number | string;
  premiumUser: number | string;
  userID: number | string;
  picture?: string | null;
};

export type CitizenLoginErrorBody = {
  error: string;
  exception?: string;
};

/** Normalized session (Flutter `SharedPreferences` / MMKV shape). */
export type CitizenSession = {
  token: string;
  cId: string;
  uName: string;
  prem: string;
  age: string;
  email: string;
  gender: string;
  userId: string;
  picture?: string | null;
};

export type GoogleAuthApiResponse = CitizenLoginSuccess & {
  needsProfile: boolean;
};

export type GoogleAuthResult = {
  session: CitizenSession;
  needsProfile: boolean;
};

export type CompleteGoogleProfileInput = {
  age: string;
  gender: string;
  provinceID: string;
  cityID: string;
  privacyAccepted: boolean;
  dataProcessingConsent: boolean;
  termsAccepted: boolean;
  notificationsConsent?: boolean;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function toSession(email: string, data: CitizenLoginSuccess): CitizenSession {
  const pic = (data.picture ?? "").toString().trim();
  return {
    token: data.token,
    cId: String(data.cityID),
    uName: data.uName,
    prem: String(data.premiumUser),
    age: String(data.age),
    email,
    gender: data.gender,
    userId: String(data.userID),
    picture: pic || null,
  };
}

/**
 * Citizen login — same contract as Flutter `Auth.login`:
 * `POST` x-www-form-urlencoded: `email`, `pass`
 */
export async function citizenLogin(
  email: string,
  password: string,
): Promise<CitizenSession> {
  const body = new URLSearchParams();
  body.set("email", email.trim());
  body.set("pass", password);

  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.login,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );

  if (!isRecord(data)) {
    throw new Error("Risposta non valida dal server.");
  }

  if (status === 401 || data.error != null) {
    throw new Error(LOGIN_FAILED_MESSAGE);
  }

  if (status !== 200) {
    throw new Error(LOGIN_FAILED_MESSAGE);
  }

  if (
    typeof data.token !== "string" ||
    typeof data.uName !== "string" ||
    data.userID === undefined
  ) {
    throw new Error("Risposta di login incompleta.");
  }

  return toSession(email, data as CitizenLoginSuccess);
}

function parseGoogleAuthResponse(
  email: string,
  data: Record<string, unknown>,
): GoogleAuthResult {
  if (
    typeof data.token !== "string" ||
    typeof data.uName !== "string" ||
    data.userID === undefined
  ) {
    throw new Error("Incomplete Google auth response.");
  }
  return {
    session: toSession(email, data as CitizenLoginSuccess),
    needsProfile: Boolean(data.needsProfile),
  };
}

/**
 * Google Sign-In — `POST` JSON `{ idToken }` only. Backend verifies with Google.
 */
export async function citizenGoogleAuth(idToken: string): Promise<GoogleAuthResult> {
  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.google,
    { idToken },
    {
      headers: { "Content-Type": "application/json" },
      validateStatus: () => true,
    },
  );

  if (!isRecord(data)) {
    throw new Error("Invalid server response.");
  }

  if (data.error != null) {
    throw new Error(
      typeof data.error === "string" ? data.error : JSON.stringify(data.error),
    );
  }

  if (status < 200 || status >= 300) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `HTTP error ${status}`,
    );
  }

  const email = typeof data.email === "string" ? data.email : "";
  if (!email) {
    throw new Error("Incomplete Google auth response (email).");
  }

  return parseGoogleAuthResponse(email, data);
}

/**
 * Finish Google sign-up profile — `POST` JSON with Bearer JWT.
 */
export async function citizenCompleteGoogleProfile(
  input: CompleteGoogleProfileInput,
): Promise<GoogleAuthResult> {
  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.completeGoogleProfile,
    {
      age: input.age.trim(),
      gender: input.gender,
      provinceID: input.provinceID,
      cityID: input.cityID,
      privacyAccepted: input.privacyAccepted ? "1" : "0",
      dataProcessingConsent: input.dataProcessingConsent ? "1" : "0",
      termsAccepted: input.termsAccepted ? "1" : "0",
      notificationsConsent: input.notificationsConsent ? "1" : "0",
    },
    {
      headers: { "Content-Type": "application/json" },
      validateStatus: () => true,
    },
  );

  if (!isRecord(data)) {
    throw new Error("Invalid server response.");
  }

  if (data.error != null) {
    throw new Error(
      typeof data.error === "string" ? data.error : JSON.stringify(data.error),
    );
  }

  if (status < 200 || status >= 300) {
    throw new Error(
      typeof data.error === "string"
        ? data.error
        : `HTTP error ${status}`,
    );
  }

  const email = typeof data.email === "string" ? data.email : "";
  if (!email) {
    throw new Error("Incomplete profile response (email).");
  }

  return parseGoogleAuthResponse(email, data);
}

export type CitizenSignupInput = {
  uName: string;
  /** ISO `YYYY-MM-DD` — on signup from “Età”, derived as today minus N years so API stays consistent. */
  dob: string;
  /** Integer string: claimed age (18+). */
  age: string;
  cID: string;
  /** Must match city’s province (spec 2.1.6). */
  provinceID: string;
  /** Optional: omit for “prefer not to say” (backend stores `U`). */
  gender?: string;
  email: string;
  password: string;
  privacyAccepted: boolean;
  dataProcessingConsent: boolean;
  termsAccepted: boolean;
  notificationsConsent?: boolean;
};

export class CitizenSignupEmailSendError extends Error {
  readonly code = "email_send_failed";
  readonly canResend: boolean;

  constructor(message: string, canResend = true) {
    super(message);
    this.name = "CitizenSignupEmailSendError";
    this.canResend = canResend;
  }
}

/**
 * Citizen signup — `POST` x-www-form-urlencoded:
 * `uName`, `cID`, `provinceID`, `email`, `pass`, optional `gender`,
 * `dob` (YYYY-MM-DD) and `age` (integer string); client derives `dob` from claimed age when signup uses Età only.
 */
export async function citizenSignup(input: CitizenSignupInput): Promise<void> {
  const body = new URLSearchParams();
  body.set("uName", input.uName.trim());
  body.set("cID", input.cID);
  body.set("provinceID", input.provinceID);
  body.set("email", input.email.trim().toLowerCase());
  if (input.gender != null && input.gender !== "") {
    body.set("gender", input.gender);
  }
  body.set("dob", input.dob.trim());
  body.set("age", input.age.trim());
  body.set("pass", input.password);
  body.set("privacyAccepted", input.privacyAccepted ? "1" : "0");
  body.set("dataProcessingConsent", input.dataProcessingConsent ? "1" : "0");
  body.set("termsAccepted", input.termsAccepted ? "1" : "0");
  body.set(
    "notificationsConsent",
    input.notificationsConsent ? "1" : "0",
  );

  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.signup,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );

  if (!isRecord(data)) {
    throw new Error("Risposta non valida dal server.");
  }

  if (data.error != null) {
    const errStr =
      typeof data.error === "string" ? data.error : JSON.stringify(data.error);
    const code = typeof data.code === "string" ? data.code : "";
    const canResend = data.canResend === true || code === "email_send_failed";
    if (
      canResend ||
      code === "email_send_failed" ||
      errStr.toLowerCase().includes("could not send verification email") ||
      errStr.toLowerCase().includes("email send failed")
    ) {
      throw new CitizenSignupEmailSendError(errStr, true);
    }
    if (data.exception != null) {
      const exStr =
        typeof data.exception === "string"
          ? data.exception
          : JSON.stringify(data.exception);
      throw new Error(`${errStr}: ${exStr}`);
    }
    throw new Error(errStr);
  }

  if (status < 200 || status >= 300) {
    const err = data as CitizenLoginErrorBody;
    throw new Error(err.error ?? `Errore HTTP ${status}`);
  }
}

/**
 * Email verification after signup — `POST` x-www-form-urlencoded: `email`, `vCode`
 * (Flask `verify` in `userAuth.py`). Treat as success only when `rows affected` is 1.
 */
export async function citizenVerifyEmail(
  email: string,
  vCode: string,
): Promise<void> {
  const body = new URLSearchParams();
  body.set("email", email.trim());
  body.set("vCode", vCode.trim());

  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.verify,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );

  if (!isRecord(data)) {
    throw new Error("Risposta non valida dal server.");
  }

  if (data.error != null) {
    if (data.exception != null) {
      throw new Error(
        typeof data.exception === "string"
          ? data.exception
          : JSON.stringify(data.exception),
      );
    }
    throw new Error(
      typeof data.error === "string" ? data.error : JSON.stringify(data.error),
    );
  }

  if (status < 200 || status >= 300) {
    const err = data as CitizenLoginErrorBody;
    throw new Error(err.error ?? `Errore HTTP ${status}`);
  }

  const rows = Number(
    (data as { "rows affected"?: number })["rows affected"] ?? 0,
  );
  if (rows !== 1) {
    throw new Error("invalid_verification_code");
  }
}

/**
 * Resend signup verification code — `POST` x-www-form-urlencoded: `email`
 */
export async function citizenResendVerification(email: string): Promise<void> {
  const body = new URLSearchParams();
  body.set("email", email.trim());

  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.resendVerification,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );

  if (!isRecord(data)) {
    throw new Error("Risposta non valida dal server.");
  }

  if (data.error != null) {
    const errStr =
      typeof data.error === "string" ? data.error : JSON.stringify(data.error);
    const code = typeof data.code === "string" ? data.code : "";
    if (
      code === "email_send_failed" ||
      errStr.toLowerCase().includes("could not send verification email")
    ) {
      throw new CitizenSignupEmailSendError(errStr, true);
    }
    throw new Error(errStr);
  }

  if (status < 200 || status >= 300) {
    throw new Error(
      typeof data.error === "string" ? data.error : `Errore HTTP ${status}`,
    );
  }
}

/**
 * Forgot password step 1 — `POST` x-www-form-urlencoded: `email`
 * (`requestReset` in `userAuth.py`).
 */
export async function citizenRequestPasswordReset(email: string): Promise<void> {
  const body = new URLSearchParams();
  body.set("email", email.trim());

  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.requestReset,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );

  if (!isRecord(data)) {
    throw new Error("password_reset_request_failed");
  }

  if (status === 404) {
    throw new Error(PASSWORD_RESET_NOT_FOUND_MESSAGE);
  }

  if (status < 200 || status >= 300 || data.error != null) {
    throw new Error("password_reset_request_failed");
  }
}

export type CitizenResetPasswordInput = {
  email: string;
  vCode: string;
  password: string;
};

/**
 * Forgot password step 2 — `POST` x-www-form-urlencoded: `email`, `vCode`, `password`
 * (`resetPassword` in `userAuth.py`). Wrong code returns **HTTP 200** with `{ error: ... }`.
 */
export async function citizenResetPassword(
  input: CitizenResetPasswordInput,
): Promise<void> {
  const body = new URLSearchParams();
  body.set("email", input.email.trim());
  body.set("vCode", input.vCode.trim());
  body.set("password", input.password);

  const { data, status } = await apiClient.post<unknown>(
    apiRoutes.auth.resetPassword,
    body.toString(),
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      validateStatus: () => true,
    },
  );

  if (!isRecord(data)) {
    throw new Error("Risposta non valida dal server.");
  }

  if (data.error != null) {
    const errStr =
      typeof data.error === "string" ? data.error : JSON.stringify(data.error);
    throw new Error(errStr);
  }

  if (status < 200 || status >= 300) {
    const err = data as CitizenLoginErrorBody;
    throw new Error(err.error ?? `Errore HTTP ${status}`);
  }
}
