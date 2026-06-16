"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { logPortalClientError } from "@/lib/logging/client-error";

export default function PoliticianSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logPortalClientError(error, { boundary: "app/politician/error.tsx" });
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
      <h2 className="text-lg font-semibold">Politician section error</h2>
      <p className="max-w-lg text-sm text-muted-foreground">{error.message}</p>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
