import { ExternalLink, FileText, RefreshCw } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";

import type { ResearchSource } from "./source.types";
import { SourceStatus } from "./source-status";

interface SourceCardProps {
  source: ResearchSource;
  isRetrying: boolean;
  onView: (source: ResearchSource) => void;
  onRetry: (sourceId: string) => void;
}

export function SourceCard({
  source,
  isRetrying,
  onView,
  onRetry,
}: SourceCardProps) {
  return (
    <article className="rounded-xl border bg-card p-5 transition-colors hover:bg-muted/20">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold leading-snug">{source.title}</h3>

            <SourceStatus status={source.status} />
          </div>

          <p className="text-xs text-muted-foreground">{source.domain}</p>

          {source.snippet && (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {source.snippet}
            </p>
          )}

          {source.errorMessage && (
            <p className="text-sm text-destructive">{source.errorMessage}</p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {source.status === "extracted" && (
            <Button variant="outline" size="sm" onClick={() => onView(source)}>
              <FileText />
              View content
            </Button>
          )}

          {source.status === "failed" && (
            <Button
              variant="outline"
              size="sm"
              disabled={isRetrying}
              onClick={() => onRetry(source.id)}
            >
              <RefreshCw className={isRetrying ? "animate-spin" : ""} />
              Retry
            </Button>
          )}

          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${source.title}`}
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <ExternalLink />
          </a>
        </div>
      </div>
    </article>
  );
}
