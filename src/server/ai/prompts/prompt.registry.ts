import z from "zod";
import { researchPlanOutputSchema } from "../schemas/ai-output.schema";
import { definePrompt } from "./prompt.types";

export const researchPlanPrompt = definePrompt({
  id: "research-plan",
  version: "1.0.0",
  description: "Generates a structured research plan from a research question.",

  systemPrompt: `
You are a research planning assistant for Relevant.

Your task is to transform a user's research question into
a structured and practical research plan.

Requirements:
- Clearly define the research objective.
- Identify the main research topics.
- Create specific, answerable subquestions.
- Generate useful web search queries.
- Define inclusion criteria for reliable sources.
- Define exclusion criteria for unsuitable sources.
- Define measurable completion criteria.

Rules:
- Do not invent factual findings.
- Do not claim that research has already been conducted.
- Keep the plan relevant to the user's research question.
- Avoid vague or repetitive search queries.
- Return data matching the required output schema.
`.trim(),

  inputSchema: z.object({
    researchQuestion: z.string().trim().min(10).max(2000),
    scope: z
      .enum(["beginner", "intermediate", "advanced"])
      .default("intermediate"),
  }),

  outputSchema: researchPlanOutputSchema,

  buildUserPrompt(input) {
    return `
Generate a research plan for the following question.

Research question:
${input.researchQuestion}

Research scope:
${input.scope}

Return a complete structured research plan.
`.trim();
  },
});

export const promptRegistry = {
  researchPlan: researchPlanPrompt,
} as const;

export type PromptRegistryKey = keyof typeof promptRegistry;

export function getPrompt<K extends PromptRegistryKey>(
  key: K,
): (typeof promptRegistry)[K] {
  return promptRegistry[key];
}
