import z from "zod";

export const researchPlanSchema = z.object({
  objective: z
    .string()
    .trim()
    .min(10, "Research objective must contain at least 10 characters.")
    .max(1000, "Research objective cannot exceed 1000 characters."),

  topics: z
    .array(z.string().trim().min(1).max(200))
    .min(1, "At least one research topic is required.")
    .max(15, "Maximum 15 research topics allowed."),

  subQuestions: z
    .array(z.string().trim().min(5).max(500))
    .min(1, "At least one sub-question is required.")
    .max(20, "Maximum 20 sub-questions allowed."),

  searchQueries: z
    .array(z.string().trim().min(3).max(300))
    .min(1, "At least one search query is required.")
    .max(20, "Maximum 20 search queries allowed."),

  inclusionCriteria: z
    .array(z.string().trim().min(3).max(300))
    .min(1, "At least one inclusion criterion is required.")
    .max(15, "Maximum 15 inclusion criteria allowed."),

  exclusionCriteria: z
    .array(z.string().trim().min(3).max(300))
    .min(1, "At least one exclusion criterion is required.")
    .max(15, "Maximum 15 exclusion criteria allowed."),

  completionCriteria: z
    .array(z.string().trim().min(3).max(300))
    .min(1, "At least one completion criterion is required.")
    .max(15, "Maximum 15 completion criteria allowed."),
});

export type ResearchPlan = z.infer<typeof researchPlanSchema>;
