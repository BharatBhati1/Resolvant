import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";
import {
  researchIdSchema,
  updateResearchStatusSchema,
} from "@/lib/validations/research";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";
import { errorResponse, successResponse } from "@/server/http";

import { transitionResearchStatus } from "@/server/services/research.service";

interface RouteContext {
  params: Promise<{
    researchId: string;
  }>;
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: "You must be signed in to update research status.",
        statusCode: 401,
      });
    }

    const { researchId } = await context.params;

    const idValidation = researchIdSchema.safeParse({ researchId });

    if (!idValidation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: "Invalid research ID.",
        statusCode: 400,
      });
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: "Request body must contain valid JSON.",
        statusCode: 400,
      });
    }

    const validation = updateResearchStatusSchema.safeParse(body);

    if (!validation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message:
          validation.error.issues[0]?.message ?? "Invalid research status.",
        statusCode: 400,
      });
    }

    const research = await transitionResearchStatus(
      researchId,
      session.user.id,
      validation.data.status,
    );

    return successResponse(research);
  } catch (error) {
    return errorResponse(error);
  }
}
