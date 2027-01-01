import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { researchIdSchema } from "@/lib/validations/research";

import { chunkAndStoreSource } from "@/server/chunks/chunk.service";
import { AppError } from "@/server/errors/app-error";
import { generateFindingsForProject } from "@/server/evidence/services/analysis.service";
import { processChunkEvidence } from "@/server/evidence/services/evidence.service";
import { errorResponse, successResponse } from "@/server/http";
import { getResearchPlan } from "@/server/planning/planning.service";
import { getResearchById } from "@/server/services/research.service";
import { sourceRepository } from "@/server/sources/source.repository";
import { claimRepository } from "@/server/evidence/repositories/claim.repository";

interface RouteContext {
  params: Promise<{
    researchId: string;
  }>;
}

export async function POST(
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
        message: "You must be signed in to analyze research.",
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

    const plan = await getResearchPlan(researchId, session.user.id);

    if (!plan || plan.status !== "approved") {
      throw new AppError({
        code: ERROR_CODES.CONFLICT,
        message: "An approved research plan is required before analysis.",
        statusCode: 409,
      });
    }

    const sources = await sourceRepository.getSourcesByProject(researchId);
    const extractedSources = sources.filter(
      (source) =>
        source.status === "extracted" &&
        typeof source.extractedContent === "string" &&
        source.extractedContent.trim().length > 0,
    );

    if (extractedSources.length === 0) {
      throw new AppError({
        code: ERROR_CODES.CONFLICT,
        message: "No extracted sources are available to analyze.",
        statusCode: 409,
      });
    }

    await claimRepository.replaceProjectAnalysisData(researchId);

    const subQuestions = plan.planData.subQuestions;

    let totalChunks = 0;
    let totalExtractedClaims = 0;
    let totalVerifiedEvidence = 0;
    let totalRejectedExcerpts = 0;

    for (const source of extractedSources) {
      const chunkResult = await chunkAndStoreSource({
        sourceId: source.id,
        content: source.extractedContent!,
      });

      totalChunks += chunkResult.chunkCount;

      for (const chunk of chunkResult.chunks) {
        const evidenceResult = await processChunkEvidence({
          researchProjectId: researchId,
          researchQuestion: research.originalQuery,
          subQuestions,
          chunk,
        });

        totalExtractedClaims += evidenceResult.extractedCount;
        totalVerifiedEvidence += evidenceResult.verifiedCount;
        totalRejectedExcerpts += evidenceResult.rejectedCount;
      }
    }

    const findings = await generateFindingsForProject(researchId, subQuestions);

    return successResponse({
      researchId,
      sourcesAnalyzed: extractedSources.length,
      chunksProcessed: totalChunks,
      claimsExtracted: totalExtractedClaims,
      evidenceVerified: totalVerifiedEvidence,
      excerptsRejected: totalRejectedExcerpts,
      findingsCount: findings.length,
      findings,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
