"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { logPortalClientError } from "@/lib/logging/client-error";

type Props = {
  children: React.ReactNode;
  boundary?: string;
};

type State = {
  error: Error | null;
};

export class PortalErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logPortalClientError(error, {
      boundary: this.props.boundary ?? "PortalErrorBoundary",
      componentStack: info.componentStack,
    });
  }

  private reset = () => {
    this.setState({ error: null });
  };

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 p-8 text-center">
          <h2 className="text-lg font-semibold">Something went wrong</h2>
          <p className="max-w-lg text-sm text-muted-foreground">
            {this.state.error.message}
          </p>
          <p className="text-xs text-muted-foreground">
            Details were written to the browser console and PM2 logs as{" "}
            <code className="rounded bg-muted px-1">[Agora Portal]</code>.
          </p>
          <div className="flex gap-2">
            <Button type="button" onClick={this.reset}>
              Try again
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => window.location.reload()}
            >
              Reload page
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
