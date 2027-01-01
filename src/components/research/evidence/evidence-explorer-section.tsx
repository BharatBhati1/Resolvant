"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Layers,
  Loader2,
  Play,
  RefreshCw,
} from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";

import type {
  EnrichedEvidenceItem,
  EvidenceRelationship,
  ResearchClaimItem,
  ResearchEvidenceResponse,
  ResearchFindingItem,
} from "./evidence.types";
import { FindingStatusBadge } from "./finding-status-badge";

type State =
  | { status: "loading" }
  | { status: "loaded"; data: ResearchEvidenceResponse }
  | { status: "error"; message: string };

type RelationshipFilter = "ALL" | EvidenceRelationship;

const relationshipFilters: { label: string; value: RelationshipFilter }[] = [
  { label: "All", value: "ALL" },
  { label: "Supporting", value: "SUPPORTING" },
  { label: "Contradicting", value: "CONTRADICTING" },
  { label: "Partial", value: "PARTIAL" },
  { label: "Contextual", value: "CONTEXTUAL" },
  { label: "Insufficient", value: "INSUFFICIENT" },
];

const relationshipBadgeStyles: Record<EvidenceRelationship, string> = {
  SUPPORTING: "bg-green-500/10 text-green-600 dark:text-green-400",
  CONTRADICTING: "bg-destructive/10 text-destructive",
  PARTIAL: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  CONTEXTUAL: "bg-muted text-muted-foreground",
  INSUFFICIENT: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
};

interface Props {
  researchId: string;
}

export function EvidenceExplorerSection({ researchId }: Props) {
  const [isSectionOpen, setIsSectionOpen] = useState(true);
  const [activeSubQuestion, setActiveSubQuestion] = useState<string | null>(
    null,
  );
  //   const [hasInitializedAccordion, setHasInitializedAccordion] = useState(false);
  const hasInitializedAccordionRef = useRef(false);

  const [state, setState] = useState<State>({ status: "loading" });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [relationshipFilter, setRelationshipFilter] =
    useState<RelationshipFilter>("ALL");
  const [expandedClaims, setExpandedClaims] = useState<Record<string, boolean>>(
    {},
  );

  const loadEvidence = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(`/api/research/${researchId}/evidence`, {
          cache: "no-store",
          signal,
        });
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error?.message ?? "Failed to load evidence explorer data.",
          );
        }

        const data = result.data as ResearchEvidenceResponse;
        setState({ status: "loaded", data });

        if (!hasInitializedAccordionRef.current) {
          hasInitializedAccordionRef.current = true;
          const firstQuestion =
            data.findings[0]?.subQuestion ??
            data.claims[0]?.subQuestion ??
            null;
          setActiveSubQuestion(firstQuestion);
        }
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
      void loadEvidence(controller.signal);
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [loadEvidence]);

  async function runAnalysis() {
    setIsAnalyzing(true);
    setActionError(null);

    try {
      const response = await fetch(`/api/research/${researchId}/analyze`, {
        method: "POST",
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ?? "Failed to run evidence analysis.",
        );
      }

      setIsSectionOpen(true);
      await loadEvidence();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Failed to run analysis.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function toggleSubQuestion(subQuestion: string) {
    setActiveSubQuestion((current) =>
      current === subQuestion ? null : subQuestion,
    );
  }

  function toggleClaim(claimId: string) {
    setExpandedClaims((prev) => ({ ...prev, [claimId]: !prev[claimId] }));
  }

  const groupedBySubQuestion = useMemo(() => {
    if (state.status !== "loaded") return [];

    const evidenceByClaim = new Map<string, EnrichedEvidenceItem[]>();
    for (const item of state.data.evidence) {
      if (
        relationshipFilter !== "ALL" &&
        item.relationship !== relationshipFilter
      ) {
        continue;
      }
      const list = evidenceByClaim.get(item.claimId) ?? [];
      list.push(item);
      evidenceByClaim.set(item.claimId, list);
    }

    const claimsBySubQuestion = new Map<string, ResearchClaimItem[]>();
    for (const claim of state.data.claims) {
      const list = claimsBySubQuestion.get(claim.subQuestion) ?? [];
      list.push(claim);
      claimsBySubQuestion.set(claim.subQuestion, list);
    }

    const subQuestions = new Set<string>([
      ...state.data.findings.map((f) => f.subQuestion),
      ...claimsBySubQuestion.keys(),
    ]);

    const findingsBySubQuestion = new Map<string, ResearchFindingItem>(
      state.data.findings.map((f) => [f.subQuestion, f]),
    );

    return Array.from(subQuestions).map((subQuestion) => {
      const claims = claimsBySubQuestion.get(subQuestion) ?? [];
      return {
        subQuestion,
        finding: findingsBySubQuestion.get(subQuestion) ?? null,
        claims: claims.map((claim) => ({
          claim,
          evidence: evidenceByClaim.get(claim.id) ?? [],
        })),
      };
    });
  }, [state, relationshipFilter]);

  return (
    <section className="rounded-xl border p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          aria-expanded={isSectionOpen}
          aria-controls="evidence-explorer-panel"
          onClick={() => setIsSectionOpen((prev) => !prev)}
          className="group flex flex-1 items-start gap-3 text-left"
        >
          <ChevronDown
            className={`mt-1 size-5 shrink-0 text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none ${
              isSectionOpen ? "rotate-0" : "-rotate-90"
            }`}
          />
          <div>
            <div className="flex items-center gap-2">
              <Layers className="size-5 text-muted-foreground" />
              <h2 className="text-lg font-semibold">Evidence Explorer</h2>
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Inspect findings, expand claims, and verify supporting or
              contradictory source excerpts.
            </p>
          </div>
        </button>

        <div className="flex shrink-0 flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={state.status === "loading" || isAnalyzing}
            onClick={() => void loadEvidence()}
          >
            <RefreshCw />
            Refresh
          </Button>
          <Button
            size="sm"
            disabled={isAnalyzing}
            onClick={() => void runAnalysis()}
          >
            <Play className={isAnalyzing ? "animate-spin" : ""} />
            {isAnalyzing ? "Analyzing..." : "Run analysis"}
          </Button>
        </div>
      </div>

      <div
        id="evidence-explorer-panel"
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
                Loading evidence explorer...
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
                  onClick={() => void loadEvidence()}
                >
                  Retry
                </Button>
              </div>
            )}

            {state.status === "loaded" && (
              <>
                <div className="flex flex-wrap gap-2">
                  {relationshipFilters.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setRelationshipFilter(item.value)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        relationshipFilter === item.value
                          ? "border-primary bg-primary text-primary-foreground"
                          : "hover:bg-muted"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                {groupedBySubQuestion.length === 0 ? (
                  <div className="rounded-xl border border-dashed py-12 text-center">
                    <Layers className="mx-auto size-9 text-muted-foreground" />
                    <h3 className="mt-4 font-semibold">
                      No analyzed evidence yet
                    </h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Run analysis on extracted sources to generate findings and
                      verified excerpts.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {groupedBySubQuestion.map((group, idx) => {
                      const isOpen = activeSubQuestion === group.subQuestion;
                      const panelId = `subquestion-panel-${idx}`;

                      return (
                        <article
                          key={group.subQuestion}
                          className="overflow-hidden rounded-xl border bg-card transition-colors"
                        >
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => toggleSubQuestion(group.subQuestion)}
                            className="flex w-full items-start justify-between gap-3 p-5 text-left transition-colors hover:bg-muted/30"
                          >
                            <div className="flex items-start gap-3">
                              <ChevronDown
                                className={`mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out motion-reduce:transition-none ${
                                  isOpen ? "rotate-0" : "-rotate-90"
                                }`}
                              />
                              <div>
                                <h3 className="font-semibold leading-snug">
                                  {group.subQuestion}
                                </h3>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {group.claims.length}{" "}
                                  {group.claims.length === 1
                                    ? "claim"
                                    : "claims"}
                                </p>
                              </div>
                            </div>

                            {group.finding && (
                              <FindingStatusBadge
                                status={group.finding.status}
                              />
                            )}
                          </button>

                          <div
                            id={panelId}
                            className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
                              isOpen
                                ? "grid-rows-[1fr] opacity-100"
                                : "grid-rows-[0fr] opacity-0"
                            }`}
                          >
                            <div className="overflow-hidden">
                              <div className="space-y-4 border-t px-5 pb-5 pt-4">
                                {group.finding && (
                                  <p className="text-sm leading-relaxed text-muted-foreground">
                                    {group.finding.content}
                                  </p>
                                )}

                                <div className="space-y-2">
                                  {group.claims.map(({ claim, evidence }) => {
                                    const isExpanded = Boolean(
                                      expandedClaims[claim.id],
                                    );
                                    return (
                                      <div
                                        key={claim.id}
                                        className="rounded-lg border bg-background/60 p-3.5"
                                      >
                                        <button
                                          type="button"
                                          onClick={() => toggleClaim(claim.id)}
                                          className="flex w-full items-start justify-between gap-3 text-left"
                                        >
                                          <span className="flex items-start gap-2 text-sm font-medium">
                                            {isExpanded ? (
                                              <ChevronDown className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                            ) : (
                                              <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                            )}
                                            {claim.text}
                                          </span>
                                          <span className="shrink-0 text-xs text-muted-foreground">
                                            {evidence.length}{" "}
                                            {evidence.length === 1
                                              ? "excerpt"
                                              : "excerpts"}
                                          </span>
                                        </button>

                                        {isExpanded && (
                                          <div className="mt-3 space-y-2.5 border-t pt-3">
                                            {evidence.length === 0 ? (
                                              <p className="text-xs text-muted-foreground">
                                                No excerpts match the current
                                                filter.
                                              </p>
                                            ) : (
                                              evidence.map((ev) => (
                                                <div
                                                  key={ev.id}
                                                  className="space-y-2 rounded-md border p-3"
                                                >
                                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <span
                                                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${relationshipBadgeStyles[ev.relationship]}`}
                                                    >
                                                      {ev.relationship}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">
                                                      {ev.sourceTitle}
                                                      {ev.sourceDomain
                                                        ? ` · ${ev.sourceDomain}`
                                                        : ""}{" "}
                                                      · offsets {ev.startOffset}
                                                      –{ev.endOffset}
                                                    </span>
                                                  </div>

                                                  <blockquote className="border-l-2 pl-3 text-sm italic">
                                                    &ldquo;{ev.excerpt}&rdquo;
                                                  </blockquote>

                                                  {ev.sourceUrl && (
                                                    <a
                                                      href={ev.sourceUrl}
                                                      target="_blank"
                                                      rel="noopener noreferrer"
                                                      className={buttonVariants(
                                                        {
                                                          variant: "link",
                                                          size: "sm",
                                                        },
                                                      )}
                                                    >
                                                      View original source
                                                      <ExternalLink className="size-3.5" />
                                                    </a>
                                                  )}
                                                </div>
                                              ))
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
