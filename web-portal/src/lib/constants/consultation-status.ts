export const consultationStatusLabels: Record<
  import("@/types/consultation").ConsultationEditorialStatus,
  string
> = {
  pending_review: "Pending review",
  approved: "Approved",
  rejected: "Rejected",
  changes_requested: "Changes requested",
};

export const consultationStatusVariants: Record<
  import("@/types/consultation").ConsultationEditorialStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  pending_review: "secondary",
  approved: "default",
  rejected: "destructive",
  changes_requested: "outline",
};
