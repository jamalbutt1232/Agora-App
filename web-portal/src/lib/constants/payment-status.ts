import type { PoliticianPaymentStatus } from "@/types/politician";

export const paymentStatusLabels: Record<PoliticianPaymentStatus, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
  failed: "Failed",
};

export const paymentStatusVariants: Record<
  PoliticianPaymentStatus,
  "default" | "secondary" | "destructive" | "outline" | "success" | "warning"
> = {
  unpaid: "warning",
  paid: "success",
  failed: "destructive",
};

/** User-facing copy for politician portal payment step. */
export const paymentStatusMessages: Record<PoliticianPaymentStatus, string> = {
  unpaid: "Payment pending.",
  paid: "Payment received. Verification pending.",
  failed: "Payment failed. Please try again.",
};

/** Normalize API values to unpaid | paid | failed. */
export function normalizePaymentStatus(
  value: string | undefined | null,
): PoliticianPaymentStatus {
  const v = (value || "").trim().toLowerCase();
  if (v === "paid" || v === "failed") return v;
  return "unpaid";
}

export function canRetryPoliticianPayment(
  paymentStatus: PoliticianPaymentStatus,
): boolean {
  return paymentStatus === "unpaid" || paymentStatus === "failed";
}
