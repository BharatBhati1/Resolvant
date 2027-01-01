import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { researchIdSchema } from "@/lib/validations/research";

import { AppError } from "@/server/errors/app-error";
import { claimRepository } from "@/server/evidence/repositories/claim.repository";
import { evidenceRepository } from "@/server/evidence/repositories/evidence.repository";
import { findingRepository } from "@/server/evidence/repositories/finding.repository";
import { errorResponse, successResponse } from "@/server/http";
import { getResearchById } from "@/server/services/research.service";
import { sourceRepository } from "@/server/sources/source.repository";

interface RouteContext {
  params: Promise<{
    researchId: string;
  }>;
}

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: "You must be signed in to view research evidence.",
        statusCode: 401,
      });
    }

    const { researchId } = await context.params;
    const validation = researchIdSchema.safeParse({ researchId });

    if (!validation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: "Invalid research ID.",
        statusCode: 400,
      });
    }

    const research = await getResearchById(researchId, session.user.id);

    if (!research) {
      throw new AppError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: "Research project not found.",
        statusCode: 404,
      });
    }

    const [sources, claims, findings] = await Promise.all([
      sourceRepository.getSourcesByProject(researchId),
      claimRepository.getClaimsByProjectId(researchId),
      findingRepository.getFindingsByProjectId(researchId),
    ]);

    const evidence = await evidenceRepository.getEvidenceByClaimIds(
      claims.map((claim) => claim.id),
    );

    const sourcesById = new Map(sources.map((source) => [source.id, source]));

    const enrichedEvidence = evidence.map((record) => {
      const source = sourcesById.get(record.researchSourceId);
      return {
        ...record,
        sourceTitle: source?.title ?? "Unknown source",
        sourceUrl: source?.url ?? null,
        sourceDomain: source?.domain ?? null,
        sourcePublishedAt: source?.publishedAt ?? null,
      };
    });

    return successResponse({
      researchId,
      totals: {
        findings: findings.length,
        claims: claims.length,
        evidence: enrichedEvidence.length,
      },
      findings,
      claims,
      evidence: enrichedEvidence,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
