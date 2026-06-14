export type ConsultationEditorialStatus =
  | "pending_review"
  | "approved"
  | "rejected"
  | "changes_requested";

export type PoliticianSubmitter = {
  id: number;
  fullName: string;
  email: string;
  role: string;
  organization: string;
  territoryType: string;
  territoryLabel: string;
};

export type ConsultationRequest = {
  id: number;
  title: string;
  details: string;
  endDate: string;
  startDate: string | null;
  resultsPublic: boolean;
  seeResultsBeforeVoting: boolean;
  isActive: boolean;
  status: ConsultationEditorialStatus;
  rejectionReason: string;
  internalNotes: string;
  submittedAt: string;
  reviewedAt: string | null;
  cityIds: number[];
  politician?: PoliticianSubmitter | null;
};

export type ConsultationStatusHistoryEntry = {
  status: string;
  note: string;
  changedAt: string;
  changedByAdminID: number | null;
};

export type ConsultationRequestDetail = ConsultationRequest & {
  history: ConsultationStatusHistoryEntry[];
};

export type PollRequest = ConsultationRequest & {
  subtitle?: string | null;
  responseType?: string | null;
};

export type PollRequestDetail = PollRequest & {
  history: ConsultationStatusHistoryEntry[];
};
