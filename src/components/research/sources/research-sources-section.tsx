"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, FileSearch, Loader2, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

import { SourceStats } from "./source-stats";
import { SourceList } from "./source-list";
import { SourceContentDialog } from "./source-content-dialog";

import type { ResearchSource, ResearchSourcesResponse } from "./source.types";

type State =
  | { status: "loading" }
  | { status: "loaded"; data: ResearchSourcesResponse }
  | { status: "error"; message: string };

interface Props {
  researchId: string;
}

export function ResearchSourcesSection({ researchId }: Props) {
  const [state, setState] = useState<State>({
    status: "loading",
  });

  const [selectedSource, setSelectedSource] = useState<ResearchSource | null>(
    null,
  );

  const [retryingSourceId, setRetryingSourceId] = useState<string | null>(null);

  const [retryError, setRetryError] = useState<string | null>(null);

  const loadSources = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(`/api/research/${researchId}/sources`, {
          cache: "no-store",
          signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error?.message ?? "Failed to load research sources.",
          );
        }

        setState({
          status: "loaded",
          data: result.data,
        });
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setState({
          status: "error",
          message:
            error instanceof Error ? error.message : "Something went wrong.",
        });
      }
    },
    [researchId],
  );

  // useEffect(() => {
  //   const controller = new AbortController();

  //   void loadSources(controller.signal);

  //   return () => controller.abort();
  // }, [loadSources]);

  // useEffect(() => {
  //   const controller = new AbortController();

  //   const handleRefresh = () => {
  //     void loadSources();
  //   };

  //   // Initial source loading
  //   void loadSources(controller.signal);

  //   // Listen for successful research execution
  //   window.addEventListener("research-sources-refresh", handleRefresh);

  //   return () => {
  //     controller.abort();

  //     window.removeEventListener("research-sources-refresh", handleRefresh);
  //   };
  // }, [loadSources]);

  useEffect(() => {
    const controller = new AbortController();

    const handleRefresh = () => {
      void loadSources();
    };

    // Listen for successful research execution.
    window.addEventListener("research-sources-refresh", handleRefresh);

    // Initial source loading.
    const timeoutId = window.setTimeout(() => {
      void loadSources(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();

      window.removeEventListener("research-sources-refresh", handleRefresh);
    };
  }, [loadSources]);

  async function viewSource(source: ResearchSource) {
    try {
      const response = await fetch(`/api/sources/${source.id}`, {
        cache: "no-store",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ?? "Failed to load source content.",
        );
      }

      setSelectedSource(result.data);
    } catch (error) {
      setRetryError(
        error instanceof Error
          ? error.message
          : "Failed to load source content.",
      );
    }
  }

  async function retrySource(sourceId: string) {
    setRetryingSourceId(sourceId);
    setRetryError(null);

    try {
      const response = await fetch(`/api/sources/${sourceId}/retry`, {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ?? "Failed to retry source extraction.",
        );
      }

      await loadSources();
    } catch (error) {
      setRetryError(
        error instanceof Error ? error.message : "Failed to retry extraction.",
      );
    } finally {
      setRetryingSourceId(null);
    }
  }

  return (
    <section className="space-y-6 rounded-xl p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FileSearch className="size-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold">Research Sources</h2>
          </div>

          <p className="mt-2 text-sm text-muted-foreground">
            Review discovered webpages and their extracted research content.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          disabled={state.status === "loading"}
          onClick={() => void loadSources()}
        >
          <RefreshCw />
          Refresh
        </Button>
      </div>

      {state.status === "loading" && (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading research sources...
        </div>
      )}

      {state.status === "error" && (
        <div className="rounded-lg border border-destructive/30 p-5">
          <div className="flex items-center gap-2 text-destructive">
            <AlertCircle className="size-4" />
            <p role="alert" className="text-sm">
              {state.message}
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void loadSources()}
          >
            Retry
          </Button>
        </div>
      )}

      {state.status === "loaded" && (
        <>
          {state.data.totalSources > 0 ? (
            <>
              <SourceStats data={state.data} />

              <SourceList
                sources={state.data.results}
                retryingSourceId={retryingSourceId}
                onView={(source) => void viewSource(source)}
                onRetry={(id) => void retrySource(id)}
              />
            </>
          ) : (
            <div className="rounded-xl border border-dashed py-12 text-center">
              <FileSearch className="mx-auto size-9 text-muted-foreground" />

              <h3 className="mt-4 font-semibold">No research sources yet</h3>

              <p className="mt-2 text-sm text-muted-foreground">
                Execute your approved research plan to discover sources.
              </p>
            </div>
          )}
        </>
      )}

      {retryError && (
        <p role="alert" className="text-sm text-destructive">
          {retryError}
        </p>
      )}

      <SourceContentDialog
        source={selectedSource}
        onClose={() => setSelectedSource(null)}
      />
    </section>
  );
}
