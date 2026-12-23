import "server-only";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";
import { getResearchById } from "@/server/services/research.service";
import { aiService, type AIService } from "@/server/ai/ai.service";

import {
  researchPlanSchema,
  type UpdateResearchPlanInput,
} from "./planning.schema";
import { buildResearchPlanningPrompts } from "./planning.prompts";
import { planningRepository } from "./planning.repository";

export type PlanningAIService = Pick<AIService, "generateObject">;

export type PlanningRepository = Pick<
  typeof planningRepository,
  | "createResearchPlan"
  | "getResearchPlanByResearchId"
  | "updateResearchPlan"
  | "approveResearchPlan"
>;

export interface GenerateResearchPlanOptions {
  ai?: PlanningAIService;
  repository?: PlanningRepository;
}

const PROMPT_VERSION = "1.0.0";

export async function generateResearchPlan(
  researchId: string,
  userId: string,
  options: GenerateResearchPlanOptions = {},
) {
  const research = await getResearchById(researchId, userId);

  if (!research) {
    throw new AppError({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: "Research project not found.",
      statusCode: 404,
    });
  }

  const prompts = buildResearchPlanningPrompts({
    title: research.title,
    originalQuery: research.originalQuery,
    description: research.description,
  });

  const ai = options.ai ?? aiService;
  const repository = options.repository ?? planningRepository;

  const result = await ai.generateObject({
    systemPrompt: prompts.systemPrompt,
    userPrompt: prompts.userPrompt,
    schema: researchPlanSchema,
  });

  // Validate again at the domain boundary.
  const validatedPlan = researchPlanSchema.parse(result.output);

  const savedPlan = await repository.createResearchPlan({
    researchId: research.id,
    generatedPlan: validatedPlan,
    planData: validatedPlan,
    model: result.model,
    promptVersion: PROMPT_VERSION,
  });

  if (!savedPlan) {
    throw new AppError({
      code: ERROR_CODES.CONFLICT,
      message: "A research plan already exists for this project.",
      statusCode: 409,
    });
  }

  return {
    researchId: research.id,
    plan: savedPlan,
    usage: result.usage,
  };
}

/**
 * Retrieve a research plan belonging to the requesting user.
 */
export async function getResearchPlan(
  researchId: string,
  userId: string,
  options: {
    repository?: PlanningRepository;
  } = {},
) {
  const research = await getResearchById(researchId, userId);

  if (!research) {
    throw new AppError({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: "Research project not found.",
      statusCode: 404,
    });
  }

  const repository = options.repository ?? planningRepository;

  const plan = await repository.getResearchPlanByResearchId(researchId, userId);

  if (!plan) {
    throw new AppError({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: "Research plan not found.",
      statusCode: 404,
    });
  }

  return plan;
}

/**
 * Update an existing draft research plan.
 */
export async function updateResearchPlan(
  researchId: string,
  userId: string,
  input: UpdateResearchPlanInput,
  options: {
    repository?: PlanningRepository;
  } = {},
) {
  await getResearchPlan(researchId, userId, options);

  const repository = options.repository ?? planningRepository;

  const updatedPlan = await repository.updateResearchPlan(
    researchId,
    userId,
    input,
  );

  if (!updatedPlan) {
    throw new AppError({
      code: ERROR_CODES.CONFLICT,
      message: "Research plan cannot be updated. It may already be approved.",
      statusCode: 409,
    });
  }

  return updatedPlan;
}

/**
 * Approve an existing draft research plan.
 */
export async function approveResearchPlan(
  researchId: string,
  userId: string,
  options: {
    repository?: PlanningRepository;
  } = {},
) {
  await getResearchPlan(researchId, userId, options);

  const repository = options.repository ?? planningRepository;

  const approvedPlan = await repository.approveResearchPlan(researchId, userId);

  if (!approvedPlan) {
    throw new AppError({
      code: ERROR_CODES.CONFLICT,
      message: "Research plan cannot be approved. It may already be approved.",
      statusCode: 409,
    });
  }

  return approvedPlan;
}
