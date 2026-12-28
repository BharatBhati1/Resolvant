import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";

import { researchIdSchema } from "@/lib/validations/research";
import { ERROR_CODES } from "@/lib/errors/error-codes";

import { AppError } from "@/server/errors/app-error";
import { errorResponse, successResponse } from "@/server/http";

import { getResearchById } from "@/server/services/research.service";
import { searchResearch } from "@/server/search/search.service";
import { processDiscoveredSources } from "@/server/sources/source.service";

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
        message: "You must be signed in to execute research.",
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

    // Verify that this research belongs to the current user.
    const research = await getResearchById(researchId, session.user.id);

    if (!research) {
      throw new AppError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: "Research project not found.",
        statusCode: 404,
      });
    }

    // Execute approved search queries and persist discovered sources.
    const searchResult = await searchResearch(researchId, session.user.id);

    // Fetch and extract discovered webpages.
    const extractionResult = await processDiscoveredSources(researchId);

    return successResponse({
      researchId,
      search: searchResult,
      extraction: extractionResult,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
