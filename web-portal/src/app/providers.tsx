"use client";

import { PortalErrorBoundary } from "@/components/common/portal-error-boundary";

export function Providers({ children }: { children: React.ReactNode }) {
  return <PortalErrorBoundary boundary="root">{children}</PortalErrorBoundary>;
}
