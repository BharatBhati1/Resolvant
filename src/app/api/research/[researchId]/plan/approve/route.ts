import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";
import z from "zod";

import { approveResearchPlan } from "@/server/planning/planning.service";
import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";
import { errorResponse, successResponse } from "@/server/http";

interface RouteContext {
  params: Promise<{
    researchId: string;
  }>;
}

/**
 * POST /api/research/[researchId]/plan/approve
 *
 * Approve an existing draft research plan.
 */
export async function POST(
  _request: Request,
  { params }: RouteContext,
): Promise<Response> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session) {
      throw new AppError({
        code: ERROR_CODES.UNAUTHORIZED,
        message: "You must be signed in to approve research plans.",
        statusCode: 401,
      });
    }

    const { researchId } = await params;

    const validation = z.string().uuid().safeParse(researchId);

    if (!validation.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: "Invalid research ID.",
        statusCode: 400,
      });
    }

    const plan = await approveResearchPlan(researchId, session.user.id);

    return successResponse(plan);
  } catch (error) {
    return errorResponse(error);
  }
}
