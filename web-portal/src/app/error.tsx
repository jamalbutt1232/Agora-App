"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { logPortalClientError } from "@/lib/logging/client-error";

export default function RootSegmentError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logPortalClientError(error, { boundary: "app/error.tsx" });
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-xl font-semibold">Portal error</h1>
      <p className="max-w-lg text-sm text-muted-foreground">{error.message}</p>
      {error.digest ? (
        <p className="text-xs text-muted-foreground">Digest: {error.digest}</p>
      ) : null}
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
