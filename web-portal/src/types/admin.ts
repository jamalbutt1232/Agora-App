import type { PoliticianApplication, PoliticianVerificationStatus } from "./politician";

export type AdminSession = {
  token: string;
  uName: string;
};

export type AdminLoginResponse = {
  token: string;
  uName: string;
  error?: string;
};

export type ApplicationListFilters = {
  status?: PoliticianVerificationStatus | "all";
  search?: string;
};

export type ApplicationDecisionPayload = {
  applicationId: number;
  action: "approve" | "reject" | "request_changes";
  internalNotes?: string;
};

export type PoliticianApplicationDetail = PoliticianApplication & {
  slaDueAt?: string;
  slaOverdue?: boolean;
  history?: { at: string; status: PoliticianVerificationStatus; note?: string }[];
};
