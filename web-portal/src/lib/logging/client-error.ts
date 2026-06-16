export type PortalClientErrorPayload = {
  message: string;
  stack?: string;
  componentStack?: string | null;
  route?: string;
  boundary?: string;
  time: string;
};

/** Structured client-side error log for PM2 / browser console diagnosis. */
export function logPortalClientError(
  error: Error,
  context: Omit<PortalClientErrorPayload, "message" | "stack" | "time"> = {},
): void {
  const payload: PortalClientErrorPayload = {
    message: error.message,
    stack: error.stack,
    componentStack: context.componentStack ?? null,
    route:
      typeof window !== "undefined" ? window.location.pathname : undefined,
    boundary: context.boundary,
    time: new Date().toISOString(),
  };

  console.error("[Agora Portal]", payload);
}
