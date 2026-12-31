import z from "zod";

export const claimRelationshipSchema = z.enum([
  "SUPPORTING",
  "CONTRADICTING",
  "PARTIAL",
  "CONTEXTUAL",
  "INSUFFICIENT",
]);

export const extractedClaimSchema = z.object({
  subQuestion: z.string().trim().min(1, "Sub-question is required"),
  text: z.string().trim().min(1, "Claim text is required"),
  evidenceExcerpt: z.string().trim().min(1, "Evidence excerpt is required"),
  relationship: claimRelationshipSchema,
});

export const claimExtractionOutputSchema = z.object({
  claims: z.array(extractedClaimSchema),
});

export const claimExtractionInputSchema = z.object({
  researchProjectId: z.string().uuid(),
  researchQuestion: z.string().trim().min(1),
  subQuestions: z.array(z.string().trim().min(1)).min(1),
  sourceId: z.string().uuid(),
  chunkId: z.string().uuid(),
  chunkHeading: z.string().nullable(),
  chunkContent: z.string().trim().min(1),
});
