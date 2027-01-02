import "server-only";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";
import type { GeneratedReportDraft } from "../report.schema";

export interface ProjectEvidenceRef {
  id: string;
  researchProjectId: string;
}

export interface ValidatedCitation {
  evidenceId: string;
  sectionIndex: number;
}

export interface CitationValidationResult {
  valid: true;
  citations: ValidatedCitation[];
}

export function validateReportCitations(params: {
  researchProjectId: string;
  draft: GeneratedReportDraft;
  projectEvidence: ProjectEvidenceRef[];
}): CitationValidationResult {
  const allowedIds = new Set<string>();
  const foreignProjectIds = new Set<string>();

  for (const record of params.projectEvidence) {
    if (record.researchProjectId === params.researchProjectId) {
      allowedIds.add(record.id);
    } else {
      foreignProjectIds.add(record.id);
    }
  }

  const citations: ValidatedCitation[] = [];
  const invalidIds: string[] = [];

  params.draft.sections.forEach((section, sectionIndex) => {
    const seenInSection = new Set<string>();

    for (const evidenceId of section.evidenceIds) {
      if (!allowedIds.has(evidenceId)) {
        invalidIds.push(
          foreignProjectIds.has(evidenceId)
            ? `${evidenceId} (cross-project)`
            : `${evidenceId} (unknown)`,
        );
        continue;
      }

      if (!seenInSection.has(evidenceId)) {
        seenInSection.add(evidenceId);
        citations.push({ evidenceId, sectionIndex });
      }
    }
  });

  if (invalidIds.length > 0) {
    throw new AppError({
      code: ERROR_CODES.AI_INVALID_RESPONSE,
      message: `Report contained unverified or cross-project evidence citations: ${invalidIds.join(", ")}`,
      statusCode: 502,
    });
  }

  return { valid: true, citations };
}
