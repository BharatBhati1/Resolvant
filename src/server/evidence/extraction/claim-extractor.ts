import "server-only";

import { AIService } from "@/server/ai/ai.service";

import {
  claimExtractionInputSchema,
  claimExtractionOutputSchema,
} from "../evidence.schema";
import type {
  ClaimExtractionInput,
  ClaimExtractionResult,
} from "../evidence.types";
import {
  buildClaimExtractionUserPrompt,
  CLAIM_EXTRACTION_SYSTEM_PROMPT,
} from "./claim-extractor.prompts";

export interface ClaimExtractorOptions {
  aiService?: Pick<AIService, "generateObject">;
}

export async function extractClaimsFromChunk(
  input: ClaimExtractionInput,
  options: ClaimExtractorOptions = {},
): Promise<ClaimExtractionResult> {
  const parsed = claimExtractionInputSchema.parse(input);
  const aiService = options.aiService ?? new AIService();

  const response = await aiService.generateObject({
    systemPrompt: CLAIM_EXTRACTION_SYSTEM_PROMPT,
    userPrompt: buildClaimExtractionUserPrompt(parsed),
    schema: claimExtractionOutputSchema,
  });

  const validatedOutput = claimExtractionOutputSchema.parse(response.output);

  return {
    sourceId: parsed.sourceId,
    chunkId: parsed.chunkId,
    model: response.model,
    usage: response.usage,
    claims: validatedOutput.claims.map((claim) => ({
      researchProjectId: parsed.researchProjectId,
      sourceId: parsed.sourceId,
      chunkId: parsed.chunkId,
      subQuestion: claim.subQuestion,
      text: claim.text,
      evidenceExcerpt: claim.evidenceExcerpt,
      relationship: claim.relationship,
    })),
  };
}
