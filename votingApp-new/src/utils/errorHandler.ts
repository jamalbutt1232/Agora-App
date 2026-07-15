import { Platform } from "react-native";
import Constants from "expo-constants";
import axios from "axios";

import { appConfig } from "../constants/appConfig";
import {
  LOGIN_FAILED_MESSAGE,
  PASSWORD_RESET_NOT_FOUND_MESSAGE,
} from "../constants/authMessages";
import { ApiRequestError } from "../services/apiClient";
import i18n from "../i18n/config";

export { LOGIN_FAILED_MESSAGE };

export function isBackendUnreachableError(error: unknown): boolean {
  return error instanceof ApiRequestError && error.status === 0;
}

export function isNetworkFailureError(error: unknown): boolean {
  if (isBackendUnreachableError(error)) {
    return true;
  }
  return axios.isAxiosError(error) && !error.response;
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    return error.message;
  }
  return error instanceof Error ? error.message : String(error);
}

/** Maps login failures to a single safe message (no account enumeration). */
export function mapCitizenLoginError(_raw: string): string {
  return i18n.t("errors.login.authFailed");
}

export function isUserNotVerifiedError(_raw: string): boolean {
  return false;
}

/** Maps backend / MySQL / Flask messages (localized). */
export function mapCitizenSignupError(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes("email already registered") || s.includes("duplicate entry") || s.includes("(1062")) {
    return i18n.t("errors.signup.duplicateEmail");
  }
  if (
    s.includes("(1452") ||
    s.includes("foreign key") ||
    s.includes("cannot add or update a child row")
  ) {
    return i18n.t("errors.signup.cityFk");
  }
  if (s.includes("incorrect string value") || s.includes("(1366")) {
    return i18n.t("errors.signup.invalidChars");
  }
  if (s.includes("data too long") || s.includes("(1406")) {
    return i18n.t("errors.signup.dataTooLong");
  }
  if (s.includes("risposta non valida dal server")) {
    return i18n.t("errors.signup.notJson");
  }
  if (s.includes("invalid_email")) {
    return i18n.t("errors.signup.invalidEmail");
  }
  if (s.includes("weak_password")) {
    return i18n.t("errors.signup.weakPassword");
  }
  if (s.includes("email_not_found") || s.includes("email not found")) {
    return i18n.t("errors.signup.emailNotFound");
  }
  if (s.includes("invalid_password")) {
    return i18n.t("errors.signup.invalidPassword");
  }
  if (s.includes("consent required")) {
    return i18n.t("errors.signup.consentRequired");
  }
  if (
    s.includes("email_send_failed") ||
    s.includes("email send failed") ||
    s.includes("could not send verification email")
  ) {
    return i18n.t("errors.signup.emailSendFailed");
  }
  if (s.includes("sql query fail")) {
    return i18n.t("errors.signup.sqlFail");
  }
  if (s.includes("incorrect post variables") || s.includes("empty post variables")) {
    return i18n.t("errors.signup.badPost");
  }
  if (s.includes("under 18")) {
    return i18n.t("errors.signup.under18");
  }
  if (s.includes("invalid dob") || s.includes("dob or age required")) {
    return i18n.t("errors.signup.invalidDob");
  }
  if (s.includes("invalid age")) {
    return i18n.t("errors.signup.invalidAge");
  }
  if (s.includes("provinceid does not match city")) {
    return i18n.t("errors.signup.provinceMismatch");
  }
  if (s.includes("invalid provinceid")) {
    return i18n.t("errors.signup.invalidProvince");
  }
  return i18n.t("errors.signup.genericFailed");
}

/** User-visible signup error; appends server detail when we only have a generic label. */
export function formatCitizenSignupAlertMessage(raw: string): string {
  const mapped = mapCitizenSignupError(raw);
  const generic = i18n.t("errors.signup.genericFailed");
  if (mapped !== generic) return mapped;
  const trimmed = raw.trim();
  if (!trimmed) return mapped;
  const max = 600;
  const extra = trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
  return `${mapped}\n\n${extra}`;
}

export function mapCitizenVerifyError(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes("invalid_verification_code")) {
    return i18n.t("errors.verify.invalidCode");
  }
  if (s.includes("already verified")) {
    return i18n.t("errors.verify.alreadyVerified");
  }
  if (s.includes("email not found") || s.includes("email_not_found")) {
    return i18n.t("errors.verify.emailNotFound");
  }
  if (
    s.includes("email_send_failed") ||
    s.includes("could not send verification email")
  ) {
    return i18n.t("errors.signup.emailSendFailed");
  }
  if (s.includes("sql query fail")) {
    return i18n.t("errors.verify.sqlFail");
  }
  return mapCitizenSignupError(raw);
}

/** `passwordrequest_screen.dart` — request reset code. */
export function mapPasswordRequestError(raw: string): string {
  const s = raw.toLowerCase();
  if (
    s.includes("no account exists with this email") ||
    raw === PASSWORD_RESET_NOT_FOUND_MESSAGE
  ) {
    return i18n.t("errors.passwordRequest.emailNotFound");
  }
  if (s.includes("email send failed")) {
    return i18n.t("errors.passwordRequest.emailSendFailed");
  }
  if (s.includes("sql query fail")) {
    return i18n.t("errors.passwordRequest.sqlFail");
  }
  if (s.includes("incorrect post variables") || s.includes("empty post variables")) {
    return i18n.t("errors.passwordRequest.badPost");
  }
  return i18n.t("errors.passwordRequest.genericFailed");
}

export function formatPasswordRequestAlertMessage(raw: string): string {
  const mapped = mapPasswordRequestError(raw);
  const generic = i18n.t("errors.passwordRequest.genericFailed");
  if (mapped !== generic) return mapped;
  const trimmed = raw.trim();
  if (!trimmed) return mapped;
  const max = 500;
  const extra = trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
  return `${mapped}\n\n${extra}`;
}

/** `passwordReset.dart` — set new password with code. */
export function mapPasswordResetError(raw: string): string {
  const s = raw.toLowerCase();
  if (s.includes("did you enter the correct verification code")) {
    return i18n.t("errors.passwordReset.wrongDetails");
  }
  if (s.includes("sql query fail")) {
    return i18n.t("errors.passwordReset.sqlFail");
  }
  return i18n.t("errors.passwordReset.genericFailed");
}

export function formatPasswordResetAlertMessage(raw: string): string {
  const mapped = mapPasswordResetError(raw);
  const generic = i18n.t("errors.passwordReset.genericFailed");
  const wrong = i18n.t("errors.passwordReset.wrongDetails");
  if (mapped !== generic && mapped !== wrong) return mapped;
  if (mapped === wrong) return mapped;
  const trimmed = raw.trim();
  if (!trimmed) return mapped;
  const max = 500;
  const extra = trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
  return `${mapped}\n\n${extra}`;
}

/**
 * Shown when Axios has no HTTP response (`ERR_NETWORK`, timeout, wrong host, etc.).
 * Includes the **resolved** `appConfig.apiBaseUrl` so you can confirm `.env` was picked up after `expo start -c`.
 */
export function buildAuthNetworkFailureMessage(detail: string, hint: string): string {
  const noResponse = i18n.t("errors.network.noResponse");
  return `${detail || noResponse}${hint}\n\n${i18n.t("errors.network.urlInUse")}\n${appConfig.apiBaseUrl}`;
}

/** Hint text for physical device vs emulator (same rules as `LoginScreen`). */
export function getAuthNetworkFailureHint(): string {
  if (Constants.isDevice === true) {
    return i18n.t("errors.network.hintDevice");
  }
  if (Platform.OS === "android") {
    return i18n.t("errors.network.hintAndroid");
  }
  if (Platform.OS === "ios") {
    return i18n.t("errors.network.hintIos");
  }
  return i18n.t("errors.network.hintGeneric");
}

/** User-facing network/backend-down message for auth and API screens. */
export function resolveNetworkAlertMessage(error: unknown): string | null {
  if (isBackendUnreachableError(error)) {
    return getApiErrorMessage(error);
  }
  if (axios.isAxiosError(error) && !error.response) {
    const code =
      error.code ??
      (error.cause instanceof Error ? error.cause.message : undefined);
    const detail = [error.message, code].filter(Boolean).join(" — ");
    return buildAuthNetworkFailureMessage(detail, getAuthNetworkFailureHint());
  }
  return null;
}
