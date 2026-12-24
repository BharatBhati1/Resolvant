"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { ResearchPlanView } from "./research-plan-view";

import type { ResearchPlan } from "@/server/planning/planning.schema";
import { ResearchPlanEditor } from "./research-plan-editor";
import { ApproveResearchPlanDialog } from "./approve-research-plan-dialog";

interface ResearchPlanRecord {
  id: string;
  planData: ResearchPlan;
  status: "draft" | "approved";
  createdAt: string | Date;
  updatedAt: string | Date;
  approvedAt: string | Date | null;
}

interface ResearchPlanningSectionProps {
  researchId: string;
}

type PlanState =
  | { status: "loading" }
  | { status: "not-found" }
  | { status: "generating" }
  | { status: "loaded"; plan: ResearchPlanRecord }
  | { status: "error"; message: string };

export function ResearchPlanningSection({
  researchId,
}: ResearchPlanningSectionProps) {
  const [state, setState] = useState<PlanState>({
    status: "loading",
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = useState(false);

  const [isApproving, setIsApproving] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);

  const loadPlan = useCallback(
    async (signal?: AbortSignal) => {
      try {
        const response = await fetch(`/api/research/${researchId}/plan`, {
          method: "GET",
          cache: "no-store",
          signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          if (response.status === 404) {
            setState({ status: "not-found" });
            return;
          }

          throw new Error(
            result.error?.message ?? "Failed to retrieve research plan.",
          );
        }

        setState({
          status: "loaded",
          plan: result.data,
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

    async function initialize() {
      await loadPlan(controller.signal);
    }

    void initialize();

    return () => {
      controller.abort();
    };
  }, [loadPlan]);

  async function generatePlan() {
    setState({ status: "generating" });

    try {
      const response = await fetch(`/api/research/${researchId}/plan`, {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ?? "Failed to generate research plan.",
        );
      }

      setState({
        status: "loaded",
        plan: result.data.plan,
      });
    } catch (error) {
      setState({
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Failed to generate research plan.",
      });
    }
  }

  async function savePlan(plan: ResearchPlan) {
    setIsSaving(true);
    setSaveError(null);

    try {
      const response = await fetch(`/api/research/${researchId}/plan`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(plan),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ?? "Failed to update research plan.",
        );
      }

      setState({
        status: "loaded",
        plan: result.data,
      });

      setIsEditing(false);
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving the research plan.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function approvePlan() {
    setIsApproving(true);
    setApprovalError(null);

    try {
      const response = await fetch(`/api/research/${researchId}/plan/approve`, {
        method: "POST",
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ?? "Failed to approve research plan.",
        );
      }

      setState({
        status: "loaded",
        plan: result.data,
      });

      setIsApprovalDialogOpen(false);
    } catch (error) {
      setApprovalError(
        error instanceof Error
          ? error.message
          : "Something went wrong while approving the research plan.",
      );
    } finally {
      setIsApproving(false);
    }
  }

  return (
    <section className="space-y-6 rounded-xl border p-6">
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="size-5 text-muted-foreground" />

          <h2 className="text-lg font-semibold">AI Research Planning</h2>
        </div>

        <p className="mt-2 text-sm text-muted-foreground">
          Develop a structured research strategy before starting source
          discovery and evidence analysis.
        </p>
      </div>

      {state.status === "loading" && (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Loading research plan...
        </div>
      )}

      {state.status === "not-found" && (
        <div className="rounded-lg border border-dashed p-8 text-center">
          <Sparkles className="mx-auto size-8 text-muted-foreground" />

          <h3 className="mt-4 font-semibold">No research plan yet</h3>

          <p className="mt-2 text-sm text-muted-foreground">
            Generate an AI-powered research plan to organize your investigation.
          </p>

          <Button
            className="mt-5 px-4 py-4"
            onClick={() => void generatePlan()}
          >
            <Sparkles />
            Generate Research Plan
          </Button>
        </div>
      )}

      {state.status === "generating" && (
        <div className="flex flex-col items-center justify-center gap-3 py-10">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />

          <p className="font-medium">Generating your research plan...</p>

          <p className="text-sm text-muted-foreground">
            This may take a little while.
          </p>
        </div>
      )}

      {state.status === "error" && (
        <div className="rounded-lg border border-destructive/30 p-5">
          <div className="flex items-center gap-2">
            <AlertCircle className="size-4 text-destructive" />

            <p role="alert" className="text-sm text-destructive">
              {state.message}
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => void loadPlan()}
          >
            <RefreshCw />
            Retry
          </Button>
        </div>
      )}

      {state.status === "loaded" && (
        <div className="space-y-6">
          {isEditing ? (
            <>
              <div>
                <h3 className="text-lg font-semibold">Edit Research Plan</h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  Modify your research strategy before approving it.
                </p>
              </div>

              {saveError && (
                <div
                  role="alert"
                  className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
                >
                  {saveError}
                </div>
              )}

              <ResearchPlanEditor
                plan={state.plan.planData}
                isSaving={isSaving}
                onSave={savePlan}
                onCancel={() => {
                  setIsEditing(false);
                  setSaveError(null);
                }}
              />
            </>
          ) : (
            <>
              {state.plan.status === "draft" && (
                <div className="flex flex-wrap justify-end gap-3">
                  <Button variant="outline" onClick={() => setIsEditing(true)}>
                    <Pencil />
                    Edit Plan
                  </Button>

                  <Button
                    onClick={() => {
                      setApprovalError(null);
                      setIsApprovalDialogOpen(true);
                    }}
                  >
                    <CheckCircle2 />
                    Approve Plan
                  </Button>
                </div>
              )}

              <ResearchPlanView
                plan={state.plan.planData}
                status={state.plan.status}
              />
            </>
          )}
        </div>
      )}

      {state.status === "loaded" &&
        state.plan.status === "draft" &&
        isApprovalDialogOpen && (
          <ApproveResearchPlanDialog
            isApproving={isApproving}
            error={approvalError}
            onConfirm={() => void approvePlan()}
            onCancel={() => {
              setIsApprovalDialogOpen(false);
              setApprovalError(null);
            }}
          />
        )}
    </section>
  );
}
