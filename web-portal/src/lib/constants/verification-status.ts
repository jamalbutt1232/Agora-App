import type { PoliticianVerificationStatus } from "@/types/politician";

export const verificationStatusLabels: Record<
  PoliticianVerificationStatus,
  string
> = {
  draft: "Draft",
  payment_pending: "Payment pending",
  payment_received: "Payment received",
  pending_verification: "Pending verification",
  verified: "Verified",
  rejected: "Rejected",
  changes_requested: "Changes requested",
};

export const verificationStatusVariants: Record<
  PoliticianVerificationStatus,
  "default" | "secondary" | "destructive" | "outline" | "success" | "warning"
> = {
  draft: "secondary",
  payment_pending: "warning",
  payment_received: "default",
  pending_verification: "warning",
  verified: "success",
  rejected: "destructive",
  changes_requested: "outline",
};

/** Applications with a final admin decision — no further approve/reject/changes actions. */
export function isTerminalVerificationStatus(
  status: PoliticianVerificationStatus,
): boolean {
  return status === "verified" || status === "rejected";
}

export function canApproveApplication(
  status: PoliticianVerificationStatus,
): boolean {
  return (
    status === "pending_verification" ||
    status === "payment_received" ||
    status === "changes_requested"
  );
}

export function canRejectOrRequestChanges(
  status: PoliticianVerificationStatus,
): boolean {
  return !isTerminalVerificationStatus(status);
}
