import type { AnalyticsSource } from "../services/politicianPremiumService";

/** Premium analytics destinations (route param `section`). */
export type PremiumAnalyticsSection =
  | "votes"
  | "consultations"
  | "polls"
  | "map"
  | "exports";

export function isPremiumAnalyticsSection(value: string | undefined): value is PremiumAnalyticsSection {
  return (
    value === "votes" ||
    value === "consultations" ||
    value === "polls" ||
    value === "map" ||
    value === "exports"
  );
}

export function sectionToAnalyticsSource(section: PremiumAnalyticsSection): AnalyticsSource | null {
  if (section === "votes") return "votes";
  if (section === "consultations") return "consultation";
  if (section === "polls") return "poll";
  return null;
}

export function lockedMessageKeyForSection(
  section: PremiumAnalyticsSection | undefined,
): string {
  if (section === "consultations") return "premium.lockedSectionConsultations";
  if (section === "polls") return "premium.lockedSectionPolls";
  if (section === "votes") return "premium.lockedSectionVotes";
  if (section === "map") return "premium.lockedSectionMap";
  if (section === "exports") return "premium.lockedSectionExports";
  return "premium.lockedBody";
}

export function titleKeyForSection(section: PremiumAnalyticsSection | undefined): string {
  if (section === "votes") return "premium.homeVotesTitle";
  if (section === "consultations") return "premium.homeConsultationsTitle";
  if (section === "polls") return "premium.homePollsTitle";
  if (section === "map") return "premium.homeMapTitle";
  if (section === "exports") return "premium.homeExportsTitle";
  return "premium.homeTitle";
}
