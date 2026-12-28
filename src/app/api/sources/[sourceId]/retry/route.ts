import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";

import { sourceIdSchema } from "@/server/sources/source.schema";
import { ERROR_CODES } from "@/lib/errors/error-codes";

import { AppError } from "@/server/errors/app-error";
import { errorResponse, successResponse } from "@/server/http";

import { getResearchById } from "@/server/services/research.service";
import { sourceRepository } from "@/server/sources/source.repository";
import { retrySourceExtraction } from "@/server/sources/source.service";

interface RouteContext {
  params: Promise<{
    sourceId: string;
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
        message: "You must be signed in to retry source extraction.",
        statusCode: 401,
      });
    }

    const { sourceId } = await context.params;

    const validation = sourceIdSchema.safeParse({ sourceId });

    if (!validation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: "Invalid source ID.",
        statusCode: 400,
      });
    }

    const source = await sourceRepository.getSourceById(sourceId);

    if (!source) {
      throw new AppError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: "Research source not found.",
        statusCode: 404,
      });
    }

    // Verify that the source belongs to the current user.
    const research = await getResearchById(
      source.researchProjectId,
      session.user.id,
    );

    if (!research) {
      throw new AppError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: "Research source not found.",
        statusCode: 404,
      });
    }

    if (source.status !== "failed") {
      throw new AppError({
        code: ERROR_CODES.CONFLICT,
        message: "Only failed sources can be retried.",
        statusCode: 409,
      });
    }

    const result = await retrySourceExtraction(sourceId);

    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
