import { researchPlanPrompt } from "./research-plan.prompt";

export const promptRegistry = {
  researchPlan: researchPlanPrompt,
} as const;

export type PromptRegistryKey = keyof typeof promptRegistry;
