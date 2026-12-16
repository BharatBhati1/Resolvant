import type { ResearchStatus } from "@/db/schema/research-projects";

export const researchTransitions: Record<
  ResearchStatus,
  readonly ResearchStatus[]
> = {
  draft: ["queued"],
  queued: ["running", "failed", "cancelled"],
  running: ["completed", "failed", "cancelled"],
  completed: [],
  failed: [],
  cancelled: [],
};

export function canTransitionResearch(
  current: ResearchStatus,
  next: ResearchStatus,
): boolean {
  return researchTransitions[current].includes(next);
}
