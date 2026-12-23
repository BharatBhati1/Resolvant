import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";
import z from "zod";

import { researchPlanSchema } from "@/server/planning/planning.schema";
import {
  generateResearchPlan,
  getResearchPlan,
  updateResearchPlan,
} from "@/server/planning/planning.service";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";
import { errorResponse, successResponse } from "@/server/http";

interface RouteContext {
  params: Promise<{
    researchId: string;
  }>;
}

async function authenticate() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    throw new AppError({
      code: ERROR_CODES.UNAUTHORIZED,
      message: "You must be signed in to access research plans.",
      statusCode: 401,
    });
  }

  return session;
}

async function validateResearchId(researchId: string) {
  const validation = z.string().uuid().safeParse(researchId);

  if (!validation.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: "Invalid research ID.",
      statusCode: 400,
    });
  }
}

/**
 * POST /api/research/[researchId]/plan
 *
 * Generate and persist a research plan.
 */
export async function POST(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const session = await authenticate();
    const { researchId } = await params;

    await validateResearchId(researchId);

    const result = await generateResearchPlan(researchId, session.user.id);

    return successResponse(result, 201);
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * GET /api/research/[researchId]/plan
 *
 * Retrieve an existing research plan.
 */
export async function GET(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const session = await authenticate();
    const { researchId } = await params;

    await validateResearchId(researchId);

    const plan = await getResearchPlan(researchId, session.user.id);

    return successResponse(plan);
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * PATCH /api/research/[researchId]/plan
 *
 * Update an existing draft research plan.
 */
export async function PATCH(
  request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const session = await authenticate();
    const { researchId } = await params;

    await validateResearchId(researchId);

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

    const validation = researchPlanSchema.safeParse(body);

    if (!validation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message:
          validation.error.issues[0]?.message ?? "Invalid research plan.",
        statusCode: 400,
      });
    }

    const plan = await updateResearchPlan(
      researchId,
      session.user.id,
      validation.data,
    );

    return successResponse(plan);
  } catch (error) {
    return errorResponse(error);
  }
}
