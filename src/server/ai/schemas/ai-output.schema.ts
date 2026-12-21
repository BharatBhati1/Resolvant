import z from "zod";

/**
 * Shared schema for structured AI output.
 * These schemas validate application data returned by an LLM.
 */

export const researchPlanOutputSchema = z.object({
  objective: z.string().trim().min(1),

  topics: z.array(z.string().trim().min(1)).min(1),

  subQuestions: z.array(z.string().trim().min(1)).min(1),

  searchQueries: z.array(z.string().trim().min(1)).min(1),

  inclusionCriteria: z.array(z.string().trim().min(1)),

  exclusionCriteria: z.array(z.string().trim().min(1)),

  completionCriteria: z.array(z.string().trim().min(1)).min(1),
});

export type ResearchPlanOutput = z.infer<typeof researchPlanOutputSchema>;

/**
 * Structured claim extracted from source content.
 */
export const factualClaimOutputSchema = z.object({
  claim: z.string().trim().min(1),

  topic: z.string().trim().min(1),

  supportingExcerpt: z.string().trim().min(1),

  relationship: z.enum([
    "SUPPORTING",
    "CONTRADICTING",
    "PARTIAL",
    "CONTEXTUAL",
    "INSUFFICIENT",
  ]),
});

export type FactualClaimOutput = z.infer<typeof factualClaimOutputSchema>;

/**
 * Structured research finding.
 */
export const researchFindingOutputSchema = z.object({
  subQuestion: z.string().trim().min(1),

  findings: z.array(z.string().trim().min(1)),

  supportingEvidence: z.array(z.string().trim().min(1)),

  contradictoryEvidence: z.array(z.string().trim().min(1)),

  evidenceGaps: z.array(z.string().trim().min(1)),

  unansweredQuestions: z.array(z.string().trim().min(1)),
});

export type ResearchFindingOutput = z.infer<typeof researchFindingOutputSchema>;

/**
 * Structured report section.
 */
export const researchReportSectionSchema = z.object({
  heading: z.string().trim().min(1),

  content: z.string().trim().min(1),

  evidenceIds: z.array(z.string().uuid()),
});

export type ResearchReportSection = z.infer<typeof researchReportSectionSchema>;
