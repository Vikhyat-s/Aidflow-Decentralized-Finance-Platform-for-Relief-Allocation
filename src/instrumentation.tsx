import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { AlertTriangle, ChevronDown } from "lucide-react";
import React, { useEffect, useState } from "react";

type CapturedError = {
  error: string;
  stack: string;
  filename?: string;
  lineno?: number;
  colno?: number;
};

function ErrorDialog({
  error,
  onClose,
}: {
  error: CapturedError;
  onClose: () => void;
}) {
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-3xl border-red-200">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="h-5 w-5" />
            Runtime Error
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">
          AidFlow hit an unexpected client-side error. Review the details below
          and check the browser console if the problem persists.
        </p>
        <Collapsible>
          <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium">
            Error details
            <ChevronDown className="h-4 w-4" />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <pre className="mt-3 max-h-64 overflow-auto rounded-md bg-muted p-4 text-xs">
              {error.stack || error.error}
            </pre>
          </CollapsibleContent>
        </Collapsible>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Dismiss
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { error: CapturedError | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      error: {
        error: error.message,
        stack: error.stack ?? "",
      },
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("AidFlow client error", {
      message: error.message,
      stack: info.componentStack || error.stack || "",
    });
  }

  render() {
    if (this.state.error) {
      return (
        <ErrorDialog
          error={this.state.error}
          onClose={() => this.setState({ error: null })}
        />
      );
    }

    return this.props.children;
  }
}

export function InstrumentationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [error, setError] = useState<CapturedError | null>(null);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      const nextError = {
        error: event.message,
        stack: event.error?.stack || "",
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      };

      event.preventDefault();
      setError(nextError);
      console.error("AidFlow window error", nextError);
    };

    const handleRejection = (event: PromiseRejectionEvent) => {
      const nextError = {
        error: event.reason?.message || "Unhandled promise rejection",
        stack: event.reason?.stack || "",
      };

      event.preventDefault();
      setError(nextError);
      console.error("AidFlow promise rejection", nextError);
    };

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, []);

  return (
    <>
      <ErrorBoundary>{children}</ErrorBoundary>
      {error ? (
        <ErrorDialog error={error} onClose={() => setError(null)} />
      ) : null}
    </>
  );
}
