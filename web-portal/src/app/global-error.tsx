"use client";

import { useEffect } from "react";
import { logPortalClientError } from "@/lib/logging/client-error";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logPortalClientError(error, { boundary: "app/global-error.tsx" });
  }, [error]);

  return (
    <html lang="en">
      <body>
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "1rem",
            padding: "2rem",
            fontFamily: "system-ui, sans-serif",
          }}
        >
          <h1 style={{ fontSize: "1.25rem", fontWeight: 600 }}>
            Agora portal failed to load
          </h1>
          <p style={{ maxWidth: "32rem", color: "#666", fontSize: "0.875rem" }}>
            {error.message}
          </p>
          {error.digest ? (
            <p style={{ fontSize: "0.75rem", color: "#888" }}>
              Digest: {error.digest}
            </p>
          ) : null}
          <button
            type="button"
            onClick={reset}
            style={{
              padding: "0.5rem 1rem",
              borderRadius: "0.375rem",
              border: "1px solid #ccc",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
