export type TerritoryType =
  | "municipality"
  | "province"
  | "region"
  | "national";

export type PoliticianVerificationStatus =
  | "draft"
  | "payment_pending"
  | "payment_received"
  | "pending_verification"
  | "verified"
  | "rejected"
  | "changes_requested";

/** Stripe participation fee state (`politicianAccount.paymentStatus`). */
export type PoliticianPaymentStatus = "unpaid" | "paid" | "failed";

export type PoliticianApplication = {
  id: number;
  fullName: string;
  email: string;
  role: string;
  organization: string;
  territoryType: TerritoryType;
  territoryLabel: string;
  officialSourceUrl?: string | null;
  status: PoliticianVerificationStatus;
  paymentStatus: PoliticianPaymentStatus;
  paidAt?: string | null;
  submittedAt: string;
  decisionAt?: string | null;
  internalNotes?: string | null;
  paymentReference?: string | null;
  figureId?: number | null;
};

export type PoliticianSignupPayload = {
  fullName: string;
  email: string;
  password: string;
  role: string;
  organization: string;
  territoryType: TerritoryType;
  territoryLabel: string;
  officialSourceUrl?: string;
};

export type PoliticianSession = {
  token: string;
  email: string;
  fullName: string;
  status: PoliticianVerificationStatus;
  figureId?: number | null;
  premiumActive?: boolean;
  premiumStatus?: string;
};
