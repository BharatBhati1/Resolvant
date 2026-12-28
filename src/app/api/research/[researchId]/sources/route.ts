import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";

import { researchIdSchema } from "@/lib/validations/research";
import { ERROR_CODES } from "@/lib/errors/error-codes";

import { AppError } from "@/server/errors/app-error";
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
        message: "You must be signed in to view research sources.",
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

    const sources = await sourceRepository.getSourcesByProject(researchId);

    return successResponse({
      researchId,
      totalSources: sources.length,
      extractedSources: sources.filter(
        (source) => source.status === "extracted",
      ).length,
      failedSources: sources.filter((source) => source.status === "failed")
        .length,
      results: sources,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
