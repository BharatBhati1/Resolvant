import z from "zod";

export const researchSubtaskSchema = z.object({
  title: z.string().trim().min(3).max(150),

  description: z.string().trim().min(10).max(1000),

  searchQuery: z.string().trim().min(5).max(500),

  expectedOutcome: z.string().trim().min(10).max(1000),

  priority: z.enum(["high", "medium", "low"]),
});

export const researchPlanSchema = z.object({
  title: z.string().trim().min(3).max(150),

  objective: z.string().trim().min(10).max(2000),

  methodology: z.string().trim().min(10).max(3000),

  subtasks: z.array(researchSubtaskSchema).min(2).max(10),

  expectedDeliverables: z
    .array(z.string().trim().min(5).max(500))
    .min(1)
    .max(10),

  estimatedComplexity: z.enum(["low", "medium", "high"]),
});

export type ResearchSubtask = z.infer<typeof researchSubtaskSchema>;

export type ResearchPlan = z.infer<typeof researchPlanSchema>;
