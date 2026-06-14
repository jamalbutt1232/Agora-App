import { useEffect, useState } from "react";

import { fetchMyPoliticianApplications } from "../services/politicianService";
import { useAuthStore } from "../store/authStore";
import type { PoliticianApplicationStatus } from "../types/politician";

export function useVerifiedPolitician() {
  const token = useAuthStore((s) => s.session?.token);
  const [application, setApplication] = useState<PoliticianApplicationStatus | null>(null);
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    let active = true;
    if (!token) {
      setApplication(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchMyPoliticianApplications()
      .then((apps) => {
        if (active) {
          setApplication(apps.find((a) => a.status === "verified") ?? null);
        }
      })
      .catch(() => {
        if (active) setApplication(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  return {
    application,
    isVerifiedPolitician: Boolean(application),
    loading,
  };
}
