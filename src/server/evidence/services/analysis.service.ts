import "server-only";

import { z } from "zod";

import type { FindingStatus } from "@/db/schema/research-findings";
import { AIService } from "@/server/ai/ai.service";
import { claimRepository } from "../repositories/claim.repository";
import {
  evidenceRepository,
  type ClaimEvidenceRecord,
} from "../repositories/evidence.repository";
import {
  findingRepository,
  type ResearchFinding,
} from "../repositories/finding.repository";

const synthesizedFindingSchema = z.object({
  content: z.string().trim().min(1),
});

export interface AnalysisServiceOptions {
  aiService?: Pick<AIService, "generateObject">;
  claimsRepo?: Pick<typeof claimRepository, "getClaimsByProjectId">;
  evidenceRepo?: Pick<typeof evidenceRepository, "getEvidenceByClaimIds">;
  findingsRepo?: Pick<typeof findingRepository, "createFindingWithEvidence">;
}

/**
 * Computes finding status deterministically from verified evidence relationships.
 */
export function deriveFindingStatus(
  records: Pick<ClaimEvidenceRecord, "relationship">[],
): FindingStatus {
  if (records.length === 0) {
    return "INSUFFICIENT_EVIDENCE";
  }

  const hasSupporting = records.some((r) => r.relationship === "SUPPORTING");
  const hasContradicting = records.some(
    (r) => r.relationship === "CONTRADICTING",
  );
  const hasPartial = records.some((r) => r.relationship === "PARTIAL");

  if (hasSupporting && hasContradicting) {
    return "CONFLICTING";
  }
  if (hasSupporting) {
    return "SUPPORTED";
  }
  if (hasPartial || hasContradicting) {
    return "PARTIALLY_SUPPORTED";
  }
  return "INSUFFICIENT_EVIDENCE";
}

export async function generateFindingsForProject(
  researchProjectId: string,
  subQuestions: string[],
  options: AnalysisServiceOptions = {},
): Promise<ResearchFinding[]> {
  const aiService = options.aiService ?? new AIService();
  const claimsRepo = options.claimsRepo ?? claimRepository;
  const evidenceRepo = options.evidenceRepo ?? evidenceRepository;
  const findingsRepo = options.findingsRepo ?? findingRepository;

  const claims = await claimsRepo.getClaimsByProjectId(researchProjectId);
  const allEvidence = await evidenceRepo.getEvidenceByClaimIds(
    claims.map((c) => c.id),
  );

  const evidenceByClaim = new Map<string, ClaimEvidenceRecord[]>();
  for (const ev of allEvidence) {
    const list = evidenceByClaim.get(ev.claimId) ?? [];
    list.push(ev);
    evidenceByClaim.set(ev.claimId, list);
  }

  const savedFindings: ResearchFinding[] = [];

  for (const subQuestion of subQuestions) {
    const matchingClaims = claims.filter((c) => c.subQuestion === subQuestion);
    const matchingEvidence = matchingClaims.flatMap(
      (c) => evidenceByClaim.get(c.id) ?? [],
    );

    const status = deriveFindingStatus(matchingEvidence);

    if (matchingEvidence.length === 0) {
      savedFindings.push(
        await findingsRepo.createFindingWithEvidence({
          researchProjectId,
          subQuestion,
          content: "No verified evidence was found for this sub-question.",
          status,
          evidenceIds: [],
        }),
      );
      continue;
    }

    const evidenceSummary = matchingEvidence
      .map((ev, idx) => `[${idx + 1}] (${ev.relationship}) "${ev.excerpt}"`)
      .join("\n");

    const response = await aiService.generateObject({
      systemPrompt:
        "Synthesize a concise, neutral research finding using ONLY the verified evidence provided. Preserve any disagreements or contradictions explicitly. Do not invent facts, citations, or confidence percentages.",
      userPrompt: `Sub-question: ${subQuestion}\nEvidence status: ${status}\n\nVerified Evidence:\n${evidenceSummary}`,
      schema: synthesizedFindingSchema,
    });

    const validated = synthesizedFindingSchema.parse(response.output);

    savedFindings.push(
      await findingsRepo.createFindingWithEvidence({
        researchProjectId,
        subQuestion,
        content: validated.content,
        status,
        evidenceIds: matchingEvidence.map((ev) => ev.id),
      }),
    );
  }

  return savedFindings;
}
