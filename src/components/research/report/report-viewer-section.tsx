"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  Download,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import type { ResearchReportResponse } from "./report.types";

type State =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "loaded"; data: ResearchReportResponse }
  | { status: "error"; message: string };

type ModalPhase = "closed" | "entering" | "open" | "exiting";

const MODAL_EXIT_MS = 200;

interface Props {
  researchId: string;
}

interface ReportDocumentBodyProps {
  data: ResearchReportResponse;
  compact?: boolean;
}

function ReportDocumentBody({
  data,
  compact = false,
}: ReportDocumentBodyProps) {
  return (
    <div className="space-y-4 sm:space-y-5">
      <article className="space-y-2 rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-2">
          <h3
            className={
              compact
                ? "text-base font-semibold"
                : "text-base font-semibold sm:text-lg"
            }
          >
            {data.report.title}
          </h3>
          <span className="text-xs tabular-nums text-muted-foreground">
            v{data.report.version} · {data.citations.length} verified citations
          </span>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {data.report.executiveSummary}
        </p>
      </article>

      <div className="space-y-3 sm:space-y-4">
        {data.report.sections.map((section, index) => (
          <article
            key={`${section.heading}-${index}`}
            className="space-y-3 rounded-xl border bg-card p-4 transition-colors duration-200 hover:border-foreground/20 motion-reduce:transition-none sm:p-5"
          >
            <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-2">
              <h4 className="font-semibold">
                {index + 1}. {section.heading}
              </h4>
              <span className="text-xs tabular-nums text-muted-foreground">
                {section.evidenceIds.length}{" "}
                {section.evidenceIds.length === 1 ? "citation" : "citations"}
              </span>
            </div>

            {section.subQuestion && (
              <p className="text-xs text-muted-foreground">
                Sub-question: {section.subQuestion}
              </p>
            )}

            <p className="text-sm leading-relaxed">{section.summary}</p>

            {section.limitations.length > 0 && (
              <div className="space-y-1.5 border-t pt-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Limitations &amp; context
                </p>
                <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                  {section.limitations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </article>
        ))}
      </div>

      {data.report.openConflicts.length > 0 && (
        <article className="space-y-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
            <AlertTriangle className="size-4 shrink-0" />
            <h4 className="text-sm font-semibold">Unresolved Disagreements</h4>
          </div>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            {data.report.openConflicts.map((conflict) => (
              <li key={conflict}>{conflict}</li>
            ))}
          </ul>
        </article>
      )}
    </div>
  );
}

export function ReportViewerSection({ researchId }: Props) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [isSectionOpen, setIsSectionOpen] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [modalPhase, setModalPhase] = useState<ModalPhase>("closed");

  const copyResetTimerRef = useRef<number | null>(null);
  const modalRafRef = useRef<number | null>(null);
  const modalExitTimerRef = useRef<number | null>(null);

  const clearCopyResetTimer = useCallback(() => {
    if (copyResetTimerRef.current !== null) {
      window.clearTimeout(copyResetTimerRef.current);
      copyResetTimerRef.current = null;
    }
  }, []);

  const clearModalTimers = useCallback(() => {
    if (modalRafRef.current !== null) {
      window.cancelAnimationFrame(modalRafRef.current);
      modalRafRef.current = null;
    }
    if (modalExitTimerRef.current !== null) {
      window.clearTimeout(modalExitTimerRef.current);
      modalExitTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearCopyResetTimer();
      clearModalTimers();
    };
  }, [clearCopyResetTimer, clearModalTimers]);

  const openModal = useCallback(() => {
    clearModalTimers();
    setModalPhase("entering");

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      setModalPhase("open");
      return;
    }

    modalRafRef.current = window.requestAnimationFrame(() => {
      modalRafRef.current = null;
      setModalPhase("open");
    });
  }, [clearModalTimers]);

  const closeModal = useCallback(() => {
    clearModalTimers();

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      setModalPhase("closed");
      return;
    }

    setModalPhase("exiting");
    modalExitTimerRef.current = window.setTimeout(() => {
      modalExitTimerRef.current = null;
      setModalPhase("closed");
    }, MODAL_EXIT_MS);
  }, [clearModalTimers]);

  const loadReport = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(`/api/research/${researchId}/report`, {
          cache: "no-store",
          signal,
        });

        if (response.status === 404) {
          setState({ status: "empty" });
          return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error?.message ?? "Failed to load research report.",
          );
        }

        setState({
          status: "loaded",
          data: result.data as ResearchReportResponse,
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

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void loadReport(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [loadReport]);

  const isModalVisible = modalPhase !== "closed";
  const isModalShown = modalPhase === "open";

  useEffect(() => {
    if (!isModalVisible) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeModal();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isModalVisible, closeModal]);

  async function fetchMarkdownPayload(): Promise<{
    markdown: string;
    filename: string;
  }> {
    const response = await fetch(
      `/api/research/${researchId}/report?format=markdown`,
      { cache: "no-store" },
    );

    if (!response.ok) {
      const result = await response.json().catch(() => null);
      throw new Error(
        result?.error?.message ?? "Failed to export Markdown report.",
      );
    }

    const markdown = await response.text();
    const disposition = response.headers.get("Content-Disposition") ?? "";
    const filenameMatch = /filename="([^"]+)"/.exec(disposition);
    const filename = filenameMatch?.[1] ?? `research-report-${researchId}.md`;

    return { markdown, filename };
  }

  async function generateReport() {
    setIsGenerating(true);
    setActionError(null);
    setCopied(false);
    clearCopyResetTimer();

    try {
      const response = await fetch(`/api/research/${researchId}/report`, {
        method: "POST",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ?? "Failed to generate research report.",
        );
      }

      setIsSectionOpen(true);
      await loadReport();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Failed to generate report.",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  async function copyMarkdown() {
    setIsCopying(true);
    setActionError(null);

    try {
      const { markdown } = await fetchMarkdownPayload();
      await navigator.clipboard.writeText(markdown);

      clearCopyResetTimer();
      setCopied(true);
      copyResetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyResetTimerRef.current = null;
      }, 2000);
    } catch (error) {
      setActionError(
        error instanceof Error
          ? error.message
          : "Failed to copy Markdown to clipboard.",
      );
    } finally {
      setIsCopying(false);
    }
  }

  async function downloadMarkdown() {
    setIsDownloading(true);
    setActionError(null);

    try {
      const { markdown, filename } = await fetchMarkdownPayload();
      const blob = new Blob([markdown], {
        type: "text/markdown;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Failed to download Markdown.",
      );
    } finally {
      setIsDownloading(false);
    }
  }

  const hasReport = state.status === "loaded";
  const report = hasReport ? state.data.report : null;

  return (
    <section className="rounded-xl border p-4 sm:p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <button
          type="button"
          aria-expanded={isSectionOpen}
          aria-controls="report-viewer-panel"
          onClick={() => setIsSectionOpen((prev) => !prev)}
          className="group flex flex-1 items-start gap-3 text-left"
        >
          <ChevronDown
            className={`mt-1 size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none ${
              isSectionOpen ? "rotate-0" : "-rotate-90"
            }`}
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <FileText className="size-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">Research Report</h2>
              {report && (
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                  v{report.version}
                </span>
              )}
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Citation-validated synthesis, limitations, open disagreements, and
              Markdown export.
            </p>
          </div>
        </button>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={state.status === "loading" || isGenerating}
            onClick={() => void loadReport()}
          >
            <RefreshCw />
            Refresh
          </Button>
          {hasReport && (
            <>
              <Button variant="outline" size="sm" onClick={openModal}>
                <Eye />
                View report
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isDownloading || isGenerating}
                onClick={() => void downloadMarkdown()}
              >
                <Download className={isDownloading ? "animate-pulse" : ""} />
                {isDownloading ? "Exporting..." : "Download MD"}
              </Button>
            </>
          )}
          <Button
            size="sm"
            disabled={isGenerating}
            onClick={() => void generateReport()}
          >
            <Sparkles className={isGenerating ? "animate-spin" : ""} />
            {isGenerating
              ? "Generating..."
              : hasReport
                ? "Regenerate report"
                : "Generate report"}
          </Button>
        </div>
      </div>

      <div
        id="report-viewer-panel"
        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
          isSectionOpen
            ? "mt-6 grid-rows-[1fr] opacity-100"
            : "mt-0 grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-6">
            {actionError && (
              <p role="alert" className="text-sm text-destructive">
                {actionError}
              </p>
            )}

            {state.status === "loading" && (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Loading research report...
              </div>
            )}

            {state.status === "error" && (
              <div className="rounded-lg border border-destructive/30 p-5">
                <div className="flex items-center gap-2 text-destructive">
                  <AlertCircle className="size-4 shrink-0" />
                  <p role="alert" className="text-sm">
                    {state.message}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => void loadReport()}
                >
                  Retry
                </Button>
              </div>
            )}

            {state.status === "empty" && (
              <div className="rounded-xl border border-dashed px-4 py-12 text-center">
                <FileText className="mx-auto size-9 text-muted-foreground" />
                <h3 className="mt-4 font-semibold">No report generated yet</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Generate a versioned report from verified findings and
                  evidence citations.
                </p>
              </div>
            )}

            {state.status === "loaded" && (
              <ReportDocumentBody data={state.data} compact />
            )}
          </div>
        </div>
      </div>

      {isModalVisible && state.status === "loaded" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-modal-title"
          className={`fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] transition-opacity duration-200 ease-out motion-reduce:transition-none sm:items-center sm:p-4 ${
            isModalShown ? "opacity-100" : "opacity-0"
          }`}
          onClick={closeModal}
        >
          <div
            className={`flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border bg-background shadow-2xl transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none sm:max-h-[88vh] sm:rounded-2xl ${
              isModalShown
                ? "translate-y-0 opacity-100 sm:scale-100"
                : "translate-y-4 opacity-0 sm:translate-y-0 sm:scale-95"
            }`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3
                    id="report-modal-title"
                    className="text-base font-semibold sm:text-lg"
                  >
                    {state.data.report.title}
                  </h3>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
                    v{state.data.report.version}
                  </span>
                </div>
                <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                  {state.data.citations.length} verified citations
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isCopying}
                  aria-live="polite"
                  onClick={() => void copyMarkdown()}
                >
                  {copied ? (
                    <>
                      <Check className="size-4 text-emerald-600 dark:text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className={isCopying ? "animate-pulse" : ""} />
                      {isCopying ? "Copying..." : "Copy MD"}
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isDownloading}
                  onClick={() => void downloadMarkdown()}
                >
                  <Download className={isDownloading ? "animate-pulse" : ""} />
                  {isDownloading ? "Exporting..." : "Download MD"}
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Close report preview"
                  onClick={closeModal}
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>

            {actionError && (
              <div className="border-b px-4 py-2.5 sm:px-6">
                <p role="alert" className="text-sm text-destructive">
                  {actionError}
                </p>
              </div>
            )}

            <div className="overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
              <ReportDocumentBody data={state.data} />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
