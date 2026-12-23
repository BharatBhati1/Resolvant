import z from "zod";

// Shared validation for individual research plan text fields.

const planTextSchema = z.string().trim().min(1).max(500);

/**
 * Complete structured research plan.
 *
 * Every AI-generated research plan must satisfy this schema
 * before it can be used or persisted.
 */
export const researchPlanSchema = z.strictObject({
  objective: z
    .string()
    .trim()
    .min(20, "Research objective must contain at least 20 characters.")
    .max(2000, "Research objective cannot exceed 2000 characters."),

  topics: z
    .array(planTextSchema)
    .min(1, "At least one research topic is required.")
    .max(10, "A maximum of 10 research topics is allowed."),

  subQuestions: z
    .array(planTextSchema)
    .min(1, "At least one subquestion is required.")
    .max(15, "A maximum of 15 subquestions is allowed."),

  searchQueries: z
    .array(z.string().trim().min(3).max(300))
    .min(1, "At least one search query is required.")
    .max(20, "A maximum of 20 search queries is allowed."),

  inclusionCriteria: z
    .array(planTextSchema)
    .min(1, "At least one inclusion criterion is required.")
    .max(10, "A maximum of 10 inclusion criteria is allowed."),

  exclusionCriteria: z
    .array(planTextSchema)
    .min(1, "At least one exclusion criterion is required.")
    .max(10, "A maximum of 10 exclusion criteria is allowed."),

  completionCriteria: z
    .array(planTextSchema)
    .min(1, "At least one completion criterion is required.")
    .max(10, "A maximum of 10 completion criteria is allowed."),
});

// Inferred TypeScript type for a validated research plan.

export type ResearchPlan = z.infer<typeof researchPlanSchema>;

export const updateResearchPlanSchema = researchPlanSchema;

export type UpdateResearchPlanInput = z.infer<typeof updateResearchPlanSchema>;
