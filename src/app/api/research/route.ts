import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";
import { createResearchSchema } from "@/lib/validations/research";
import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";
import {
  createResearch,
  getUserResearch,
} from "@/server/services/research.service";
import { successResponse, errorResponse } from "@/server/http";
import { researchListSchema } from "@/lib/validations/research-list";

export async function POST(request: Request): Promise<Response> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: "You must be signed in to create research.",
        statusCode: 401,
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

    const validation = createResearchSchema.safeParse(body);

    if (!validation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message:
          validation.error.issues[0]?.message ??
          "Invalid research information.",
        statusCode: 400,
      });
    }

    const research = await createResearch(session.user.id, validation.data);

    return successResponse(research, 201);
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * GET  /api/research
 */

export async function GET(request: Request): Promise<Response> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: "You must be signed in to view research.",
        statusCode: 401,
      });
    }

    const url = new URL(request.url);

    const validation = researchListSchema.safeParse(
      Object.fromEntries(url.searchParams.entries()),
    );

    if (!validation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message:
          validation.error.issues[0]?.message ??
          "Invalid research listing parameters.",
        statusCode: 400,
      });
    }

    const result = await getUserResearch(session.user.id, {
      page: validation.data.page,
      limit: validation.data.limit,
      status: validation.data.status,
      search: validation.data.search,
      sortBy: validation.data.sort,
      sortOrder: validation.data.order,
    });

    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
