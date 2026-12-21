import z from "zod";

import { researchPlanSchema } from "../schemas/research-plan.schema";
import type { AIPrompt } from "./prompt.types";

const researchPlanInputSchema = z.object({
  researchQuestion: z.string().trim().min(10).max(2000),
  scope: z.enum(["beginner", "intermediate", "advanced"]),
});

export type ResearchPlanInput = z.infer<typeof researchPlanInputSchema>;

export const researchPlanPrompt: AIPrompt<
  ResearchPlanInput,
  z.infer<typeof researchPlanSchema>
> = {
  id: "research-plan",
  version: "1.0.0",
  description: "Generate a structured research plan from a research question.",

  inputSchema: researchPlanInputSchema,
  outputSchema: researchPlanSchema,

  systemPrompt: `
You are an expert research planning assistant.

Your task is to create a structured and practical research plan.

Requirements:
- Understand the user's research question.
- Identify the main research topics.
- Generate specific, answerable subquestions.
- Generate useful web search queries.
- Define inclusion criteria for reliable sources.
- Define exclusion criteria for unsuitable sources.
- Define measurable completion criteria.

Adapt the depth of the plan to the requested research scope.

Do not invent research findings or claim that research has already been performed.

Return only valid JSON matching the required output schema.
`.trim(),

  buildUserPrompt: (input) =>
    `
Research question:
${input.researchQuestion}

Research scope:
${input.scope}

Generate a comprehensive research plan.
`.trim(),
};
