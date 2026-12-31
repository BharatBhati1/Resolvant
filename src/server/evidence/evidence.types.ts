import type { z } from "zod";

import type {
  claimExtractionOutputSchema,
  claimRelationshipSchema,
  extractedClaimSchema,
} from "./evidence.schema";

export type ClaimRelationship = z.infer<typeof claimRelationshipSchema>;

export type ExtractedClaim = z.infer<typeof extractedClaimSchema>;

export type ClaimExtractionOutput = z.infer<typeof claimExtractionOutputSchema>;

export interface ClaimExtractionInput {
  researchProjectId: string;
  researchQuestion: string;
  subQuestions: string[];
  sourceId: string;
  chunkId: string;
  chunkHeading: string | null;
  chunkContent: string;
}

export interface TracedClaim {
  researchProjectId: string;
  sourceId: string;
  chunkId: string;
  subQuestion: string;
  text: string;
  evidenceExcerpt: string;
  relationship: ClaimRelationship;
}

export interface ClaimExtractionResult {
  sourceId: string;
  chunkId: string;
  model: string;
  claims: TracedClaim[];
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
}
