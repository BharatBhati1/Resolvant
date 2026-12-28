import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";

import { sourceIdSchema } from "@/server/sources/source.schema";
import { ERROR_CODES } from "@/lib/errors/error-codes";

import { AppError } from "@/server/errors/app-error";
import { errorResponse, successResponse } from "@/server/http";

import { getResearchById } from "@/server/services/research.service";
import { sourceRepository } from "@/server/sources/source.repository";

interface RouteContext {
  params: Promise<{
    sourceId: string;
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
        message: "You must be signed in to view this source.",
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

    // Verify ownership through the parent research project.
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

    return successResponse(source);
  } catch (error) {
    return errorResponse(error);
  }
}
