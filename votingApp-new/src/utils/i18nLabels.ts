import type { TFunction } from "i18next";

import type { PoliticianVerificationStatus } from "../types/politician";

function translateKey(t: TFunction, key: string, fallback: string): string {
  const translated = t(key);
  return translated === key ? fallback : translated;
}

export function translatePoliticianVerificationStatus(
  status: PoliticianVerificationStatus | string,
  t: TFunction,
): string {
  return translateKey(t, `politicianRequest.status.${status}`, String(status));
}

export function translatePaymentStatus(status: string, t: TFunction): string {
  return translateKey(t, `politicianRequest.payment.${status}`, status);
}

export function translatePremiumStatus(status: string, t: TFunction): string {
  return translateKey(t, `premium.status.${status}`, status);
}

export function translateTerritoryType(type: string, t: TFunction): string {
  return translateKey(t, `politicianRequest.territory.${type}`, type);
}

export function translateBallotStatus(status: string, t: TFunction): string {
  const submit = translateKey(t, `politicianSubmit.status.${status}`, "");
  if (submit && submit !== `politicianSubmit.status.${status}`) return submit;
  return translateKey(t, `dataExport.status.${status}`, status);
}

export function translateVerifiedBadge(t: TFunction): string {
  return t("common.verifiedBadge");
}

export function translateSystemLabel(label: string, t: TFunction): string {
  const normalized = label.trim().toLowerCase();
  const map: Record<string, string> = {
    verified: "politicianRequest.status.verified",
    pending: "politicianRequest.status.pending_verification",
    approved: "politicianSubmit.status.approved",
    rejected: "politicianRequest.status.rejected",
  };
  const key = map[normalized];
  return key ? translateKey(t, key, label) : label;
}
