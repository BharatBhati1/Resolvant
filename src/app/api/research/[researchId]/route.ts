import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";
import { updateResearchSchema } from "@/lib/validations/research";
import { ERROR_CODES } from "@/lib/errors/error-codes";

import { AppError } from "@/server/errors/app-error";
import {
  deleteResearch,
  updateResearch,
} from "@/server/services/research.service";
import { errorResponse, successResponse } from "@/server/http";
import z from "zod";

interface RouteContext {
  params: Promise<{
    researchId: string;
  }>;
}

export async function PATCH(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: "You must be signed in to update research.",
        statusCode: 401,
      });
    }

    const { researchId } = await params;

    const researchIdSchema = (await import("zod")).z.string().uuid();

    const idValidation = researchIdSchema.safeParse(researchId);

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

    const validation = updateResearchSchema.safeParse(body);

    if (!validation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message:
          validation.error.issues[0]?.message ??
          "Invalid research information.",
        statusCode: 400,
      });
    }

    const research = await updateResearch(
      researchId,
      session.user.id,
      validation.data,
    );

    return successResponse(research);
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * DELETE   /api/research/[researchId]
 */

export async function DELETE(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: "You must be signed in to delete research.",
        statusCode: 401,
      });
    }

    const { researchId } = await params;

    const idValidation = z.string().uuid().safeParse(researchId);

    if (!idValidation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: "Invalid research ID.",
        statusCode: 400,
      });
    }

    const deletedResearch = await deleteResearch(researchId, session.user.id);

    return successResponse(deletedResearch);
  } catch (error) {
    return errorResponse(error);
  }
}
