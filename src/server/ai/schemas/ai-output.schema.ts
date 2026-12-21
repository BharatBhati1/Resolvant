import { z } from "zod";

/**
 * Shared schemas for structured AI outputs.
 * These schemas are reused by research planning,
 * evidence analysis, synthesis and report generation.
 */

export const researchPlanOutputSchema = z.object({
  objective: z.string().min(1),
  topics: z.array(z.string().min(1)).min(1),
  subQuestions: z.array(z.string().min(1)).min(1),
  searchQueries: z.array(z.string().min(1)).min(1),
  inclusionCriteria: z.array(z.string().min(1)),
  exclusionCriteria: z.array(z.string().min(1)),
  completionCriteria: z.array(z.string().min(1)).min(1),
});

export const evidenceRelationshipSchema = z.enum([
  "SUPPORTING",
  "CONTRADICTING",
  "PARTIAL",
  "CONTEXTUAL",
  "INSUFFICIENT",
]);

export const extractedClaimSchema = z.object({
  text: z.string().min(1),
  topic: z.string().min(1),
  excerpt: z.string().min(1),
  evidenceRelationship: evidenceRelationshipSchema,
});

export const claimExtractionOutputSchema = z.object({
  claims: z.array(extractedClaimSchema),
});

export const researchFindingSchema = z.object({
  subQuestion: z.string().min(1),
  findings: z.array(z.string().min(1)),
  supportingEvidence: z.array(z.string().min(1)),
  contradictoryEvidence: z.array(z.string().min(1)),
  insufficientEvidence: z.array(z.string().min(1)),
  unansweredQuestions: z.array(z.string().min(1)),
});

export const researchSynthesisOutputSchema = z.object({
  findings: z.array(researchFindingSchema),
});

export const reportSectionSchema = z.object({
  heading: z.string().min(1),
  content: z.string().min(1),
  evidenceIds: z.array(z.string().uuid()),
});

export const reportOutputSchema = z.object({
  title: z.string().min(1),
  executiveSummary: z.string().min(1),
  methodology: z.string().min(1),
  sections: z.array(reportSectionSchema).min(1),
  contradictionsAndLimitations: z.array(z.string().min(1)),
  conclusion: z.string().min(1),
});

export type ResearchPlanOutput = z.infer<typeof researchPlanOutputSchema>;

export type ExtractedClaimOutput = z.infer<typeof extractedClaimSchema>;

export type ClaimExtractionOutput = z.infer<typeof claimExtractionOutputSchema>;

export type ResearchFindingOutput = z.infer<typeof researchFindingSchema>;

export type ResearchSynthesisOutput = z.infer<
  typeof researchSynthesisOutputSchema
>;

export type ReportOutput = z.infer<typeof reportOutputSchema>;
