import { useQuery } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, RefreshCw } from "lucide-react";
import { getConfig } from "@/core/config";
import { ApiProblemError } from "@/core/errors";
import { fetchHealth, fetchSystemInfo } from "@/lib/api/system";
import { cn } from "@/lib/utils";

function formatError(error: unknown): { title: string; detail: string; requestId?: string } {
  if (error instanceof ApiProblemError) {
    return {
      title: `${error.problem.title} (${error.status})`,
      detail: error.problem.detail ?? error.message,
      requestId: error.requestId,
    };
  }
  return {
    title: "Unexpected Error",
    detail: error instanceof Error ? error.message : "Unknown failure",
  };
}

export function SystemStatusPage() {
  const config = getConfig();

  const healthQuery = useQuery({
    queryKey: ["system", "health"],
    queryFn: ({ signal }) => fetchHealth(signal),
    retry: false,
  });

  const infoQuery = useQuery({
    queryKey: ["system", "info"],
    queryFn: ({ signal }) => fetchSystemInfo(signal),
    retry: false,
  });

  const isFetching = healthQuery.isFetching || infoQuery.isFetching;
  const activeError = infoQuery.error ?? healthQuery.error;
  const isHealthy =
    healthQuery.isSuccess && infoQuery.isSuccess && healthQuery.data.status === "ok";

  const handleRefresh = (): void => {
    void healthQuery.refetch();
    void infoQuery.refetch();
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">System Status</h1>
          <p className="text-sm text-muted-foreground">
            Connected API endpoint:{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
              {config.apiBaseUrl || "(same-origin)"}
              {config.apiPrefix}
            </code>
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isFetching}
          className={cn(
            "inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50",
          )}
        >
          <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {activeError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm"
        >
          {(() => {
            const parsed = formatError(activeError);
            return (
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-medium text-destructive">{parsed.title}</p>
                  <p className="text-muted-foreground">{parsed.detail}</p>
                  {parsed.requestId ? (
                    <p className="font-mono text-xs text-muted-foreground">
                      request_id: {parsed.requestId}
                    </p>
                  ) : null}
                </div>
              </div>
            );
          })()}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-lg border border-border bg-card p-5">
          <h2 className="text-sm font-medium text-muted-foreground">
            Backend Liveness ({config.apiPrefix}/health)
          </h2>
          <div className="mt-3 flex items-center gap-2">
            {healthQuery.isPending ? (
              <span className="text-sm text-muted-foreground">Checking...</span>
            ) : healthQuery.isSuccess ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                <span className="font-mono text-sm font-medium">{healthQuery.data.status}</span>
              </>
            ) : (
              <span className="font-mono text-sm text-destructive">unreachable</span>
            )}
          </div>
        </article>

        <article className="rounded-lg border border-border bg-card p-5">
          <h2 className="text-sm font-medium text-muted-foreground">
            Backend Metadata ({config.apiPrefix}/)
          </h2>
          {infoQuery.isPending ? (
            <p className="mt-3 text-sm text-muted-foreground">Loading...</p>
          ) : infoQuery.isSuccess ? (
            <dl className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-medium">{infoQuery.data.name}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Version</dt>
                <dd className="font-mono">{infoQuery.data.version}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted-foreground">Environment</dt>
                <dd className="font-mono">{infoQuery.data.environment}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-3 font-mono text-sm text-destructive">unavailable</p>
          )}
        </article>
      </div>

      {isHealthy ? (
        <p className="text-xs text-muted-foreground">
          Baseline frontend-to-backend connection is healthy. Replace this route with your first
          product feature when starting a project.
        </p>
      ) : null}
    </section>
  );
}
