export type PoliticianTerritoryType =
  | "municipality"
  | "province"
  | "region"
  | "national";

export type PoliticianVerificationStatus =
  | "payment_pending"
  | "payment_received"
  | "pending_verification"
  | "verified"
  | "rejected"
  | "changes_requested";

export type PoliticianSignupPayload = {
  fullName: string;
  email: string;
  password: string;
  role: string;
  organization: string;
  territoryType: PoliticianTerritoryType;
  territoryLabel: string;
  officialSourceUrl?: string;
  pictureUrl?: string;
};

export type PoliticianSignupResult = {
  message: string;
  applicationId: number;
};

export type PoliticianSession = {
  token: string;
  email: string;
  fullName: string;
  status: PoliticianVerificationStatus;
  figureId?: number | null;
};

export type PoliticianApplicationStatus = {
  id: number;
  fullName: string;
  email: string;
  role: string;
  organization: string;
  territoryType: PoliticianTerritoryType;
  territoryLabel: string;
  officialSourceUrl?: string | null;
  status: PoliticianVerificationStatus;
  paymentStatus?: string;
  submittedAt?: string | null;
  decisionAt?: string | null;
  slaDueAt?: string | null;
  figureId?: number | null;
  linkedUserId?: number | null;
};

export type StoredPoliticianRequest = PoliticianApplicationStatus & {
  isMine?: boolean;
};
