"use client";

import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

interface ApproveResearchPlanDialogProps {
  isApproving: boolean;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ApproveResearchPlanDialog({
  isApproving,
  error,
  onConfirm,
  onCancel,
}: ApproveResearchPlanDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onKeyDown={(event) => {
        if (event.key === "Escape" && !isApproving) {
          onCancel();
        }
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="approve-plan-title"
        aria-describedby="approve-plan-description"
        className="w-full max-w-md space-y-5 rounded-xl border bg-background p-6 shadow-xl"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-primary/10 p-3">
            <ShieldCheck className="size-6 text-primary" />
          </div>

          <div>
            <h2 id="approve-plan-title" className="text-lg font-semibold">
              Approve Research Plan
            </h2>

            <p className="text-xs text-muted-foreground">
              Final confirmation required
            </p>
          </div>
        </div>

        <p
          id="approve-plan-description"
          className="text-sm leading-6 "
        >
          Are you sure you want to approve this research plan? Once approved,
          the plan becomes read-only and cannot be edited.
        </p>

        <div className="rounded-lg border p-3">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />

            <p className="text-xs leading-5 text-muted-foreground">
              Review your research objective, topics, questions, search queries,
              and completion criteria before proceeding.
            </p>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive/30 p-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={isApproving}
            onClick={onCancel}
          >
            Cancel
          </Button>

          <Button type="button" disabled={isApproving} onClick={onConfirm}>
            {isApproving && <Loader2 className="size-4 animate-spin" />}

            {isApproving ? "Approving..." : "Confirm Approval"}
          </Button>
        </div>
      </div>
    </div>
  );
}
