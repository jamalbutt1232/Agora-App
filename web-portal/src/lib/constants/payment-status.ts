import type { PoliticianPaymentStatus } from "@/types/politician";

export const paymentStatusLabels: Record<PoliticianPaymentStatus, string> = {
  unpaid: "Unpaid",
  paid: "Paid",
};

export const paymentStatusVariants: Record<
  PoliticianPaymentStatus,
  "default" | "secondary" | "destructive" | "outline" | "success" | "warning"
> = {
  unpaid: "warning",
  paid: "success",
};

/** Normalize API values; unknown strings fall back to unpaid. */
export function normalizePaymentStatus(
  value: string | undefined | null,
): PoliticianPaymentStatus {
  return value === "paid" ? "paid" : "unpaid";
}
