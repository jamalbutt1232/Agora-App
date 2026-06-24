import { useEffect, useMemo, useState } from "react";

import { fetchMyPoliticianApplications } from "../services/politicianService";
import { useAuthStore } from "../store/authStore";
import type {
  PoliticianApplicationStatus,
  PoliticianVerificationStatus,
} from "../types/politician";

/** Application statuses that block submitting a new politician registration. */
export const BLOCKING_POLITICIAN_APPLICATION_STATUSES: PoliticianVerificationStatus[] = [
  "payment_pending",
  "payment_received",
  "pending_verification",
  "verified",
  "changes_requested",
];

export function hasBlockingPoliticianApplication(
  applications: PoliticianApplicationStatus[],
): boolean {
  return applications.some((app) =>
    BLOCKING_POLITICIAN_APPLICATION_STATUSES.includes(app.status),
  );
}

export function canSubmitPoliticianApplication(
  applications: PoliticianApplicationStatus[],
): boolean {
  return !hasBlockingPoliticianApplication(applications);
}

export function usePoliticianApplicant() {
  const token = useAuthStore((s) => s.session?.token);
  const [applications, setApplications] = useState<PoliticianApplicationStatus[]>([]);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    let active = true;
    if (!token) {
      setApplications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchMyPoliticianApplications()
      .then((rows) => {
        if (active) setApplications(rows);
      })
      .catch(() => {
        if (active) setApplications([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const verifiedApplication = useMemo(
    () => applications.find((a) => a.status === "verified") ?? null,
    [applications],
  );

  const isVerifiedPolitician = Boolean(verifiedApplication);
  const hasPoliticianApplication = applications.some((a) => a.status !== "rejected");
  const canSubmitNewApplication = canSubmitPoliticianApplication(applications);
  /** Premium nav matches Dashboard: verified politicians only. */
  const showPremiumNav = isVerifiedPolitician;

  return {
    applications,
    verifiedApplication,
    isVerifiedPolitician,
    hasPoliticianApplication,
    canSubmitNewApplication,
    showPremiumNav,
    loading,
    refetch: async () => {
      if (!token) return [];
      const rows = await fetchMyPoliticianApplications();
      setApplications(rows);
      return rows;
    },
  };
}
