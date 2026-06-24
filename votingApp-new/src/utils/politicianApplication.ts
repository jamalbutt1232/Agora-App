import type { PoliticianVerificationStatus } from "../types/politician";
import type { PoliticianPaymentStatus } from "../services/politicianPaymentService";

const PAID_APPLICATION_STATUSES: PoliticianVerificationStatus[] = [
  "payment_received",
  "pending_verification",
  "verified",
];

/** True when participation fee is confirmed (backend source of truth). */
export function isPoliticianApplicationPaymentComplete(
  status: PoliticianVerificationStatus | string,
  payment?: PoliticianPaymentStatus | null,
): boolean {
  if (payment?.paymentStatus === "paid") {
    return true;
  }
  return PAID_APPLICATION_STATUSES.includes(status as PoliticianVerificationStatus);
}
