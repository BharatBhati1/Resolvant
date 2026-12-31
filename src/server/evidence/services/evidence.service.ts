import "server-only";

import type { ResearchChunk } from "@/server/chunks/chunk.types";
import { extractClaimsFromChunk } from "../extraction/claim-extractor";
import { claimRepository } from "../repositories/claim.repository";
import { evidenceRepository } from "../repositories/evidence.repository";
import { validateEvidenceExcerpt } from "../validation/evidence-validator";

export interface ProcessChunkEvidenceInput {
  researchProjectId: string;
  researchQuestion: string;
  subQuestions: string[];
  chunk: ResearchChunk;
}

export interface ProcessChunkEvidenceResult {
  sourceId: string;
  chunkId: string;
  extractedCount: number;
  verifiedCount: number;
  rejectedCount: number;
}

export interface EvidenceServiceOptions {
  extractClaims?: typeof extractClaimsFromChunk;
  validateExcerpt?: typeof validateEvidenceExcerpt;
  claimsRepo?: Pick<typeof claimRepository, "createClaim">;
  evidenceRepo?: Pick<typeof evidenceRepository, "createEvidence">;
}

export async function processChunkEvidence(
  input: ProcessChunkEvidenceInput,
  options: EvidenceServiceOptions = {},
): Promise<ProcessChunkEvidenceResult> {
  const extract = options.extractClaims ?? extractClaimsFromChunk;
  const validate = options.validateExcerpt ?? validateEvidenceExcerpt;
  const claimsRepo = options.claimsRepo ?? claimRepository;
  const evidenceRepo = options.evidenceRepo ?? evidenceRepository;

  const extraction = await extract({
    researchProjectId: input.researchProjectId,
    researchQuestion: input.researchQuestion,
    subQuestions: input.subQuestions,
    sourceId: input.chunk.researchSourceId,
    chunkId: input.chunk.id,
    chunkHeading: input.chunk.heading,
    chunkContent: input.chunk.content,
  });

  let verifiedCount = 0;
  let rejectedCount = 0;

  for (const claim of extraction.claims) {
    const verification = validate({
      chunkContent: input.chunk.content,
      chunkStartOffset: input.chunk.startOffset,
      excerpt: claim.evidenceExcerpt,
      relationship: claim.relationship,
    });

    if (verification.status !== "VERIFIED") {
      rejectedCount++;
      continue;
    }

    const savedClaim = await claimsRepo.createClaim({
      researchProjectId: input.researchProjectId,
      subQuestion: claim.subQuestion,
      text: claim.text,
    });

    await evidenceRepo.createEvidence({
      claimId: savedClaim.id,
      researchSourceId: input.chunk.researchSourceId,
      researchChunkId: input.chunk.id,
      excerpt: verification.verifiedExcerpt,
      relationship: verification.relationship,
      startOffset: verification.sourceStartOffset,
      endOffset: verification.sourceEndOffset,
    });

    verifiedCount++;
  }

  return {
    sourceId: input.chunk.researchSourceId,
    chunkId: input.chunk.id,
    extractedCount: extraction.claims.length,
    verifiedCount,
    rejectedCount,
  };
}
