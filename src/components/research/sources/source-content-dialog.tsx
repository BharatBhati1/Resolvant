"use client";

import { ExternalLink, X } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";

import type { ResearchSource } from "./source.types";

interface SourceContentDialogProps {
  source: ResearchSource | null;
  onClose: () => void;
}

export function SourceContentDialog({
  source,
  onClose,
}: SourceContentDialogProps) {
  if (!source) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="source-dialog-title"
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border bg-background shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b p-5">
          <div className="min-w-0">
            <h2 id="source-dialog-title" className="font-semibold">
              {source.title}
            </h2>

            <p className="mt-1 text-xs text-muted-foreground">
              {source.domain}
            </p>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X />
          </Button>
        </div>

        <div className="overflow-y-auto p-5">
          {source.extractedContent ? (
            <article className="whitespace-pre-wrap text-sm leading-7">
              {source.extractedContent}
            </article>
          ) : (
            <p className="text-sm text-muted-foreground">
              No extracted content is available.
            </p>
          )}
        </div>

        <div className="flex justify-end border-t p-4">
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            <ExternalLink />
            Original webpage
          </a>
        </div>
      </div>
    </div>
  );
}
