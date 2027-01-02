import "server-only";

import { AIService } from "@/server/ai/ai.service";
import { claimRepository } from "@/server/evidence/repositories/claim.repository";
import { evidenceRepository } from "@/server/evidence/repositories/evidence.repository";
import { findingRepository } from "@/server/evidence/repositories/finding.repository";
import {
  generatedReportDraftSchema,
  type GeneratedReportDraft,
} from "../report.schema";
import { validateReportCitations } from "../validation/citation-validator";

export interface GenerateReportOptions {
  aiService?: Pick<AIService, "generateObject">;
}

export async function buildValidatedReportDraft(
  params: {
    researchProjectId: string;
    researchQuestion: string;
    projectEvidenceIds: string[];
  },
  options: GenerateReportOptions = {},
): Promise<{
  draft: GeneratedReportDraft;
  citationIds: { evidenceId: string; sectionIndex: number }[];
}> {
  const aiService = options.aiService ?? new AIService();

  const [findings, claims] = await Promise.all([
    findingRepository.getFindingsByProjectId(params.researchProjectId),
    claimRepository.getClaimsByProjectId(params.researchProjectId),
  ]);

  const claimEvidenceRows = await evidenceRepository.getEvidenceByClaimIds(
    claims.map((c) => c.id),
  );

  const allowedEvidence = claimEvidenceRows.map((ev) => ({
    id: ev.id,
    researchProjectId: params.researchProjectId,
  }));

  const promptPayload = JSON.stringify(
    {
      researchQuestion: params.researchQuestion,
      findings: findings.map((f) => ({
        subQuestion: f.subQuestion,
        status: f.status,
        content: f.content,
      })),
      verifiedEvidence: claimEvidenceRows.map((ev) => ({
        evidenceId: ev.id,
        relationship: ev.relationship,
        excerpt: ev.excerpt,
      })),
    },
    null,
    2,
  );

  const response = await aiService.generateObject({
    systemPrompt:
      "Write a grounded research report using ONLY the supplied findings and verified evidence IDs. Never invent evidence IDs, URLs, or confidence percentages. Explicitly list disagreements in openConflicts.",
    userPrompt: promptPayload,
    schema: generatedReportDraftSchema,
  });

  const draft = generatedReportDraftSchema.parse(response.output);
  const validation = validateReportCitations({
    researchProjectId: params.researchProjectId,
    draft,
    projectEvidence: allowedEvidence,
  });

  return {
    draft,
    citationIds: validation.citations,
  };
}
