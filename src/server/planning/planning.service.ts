import "server-only";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";
import { getResearchById } from "@/server/services/research.service";
import { aiService, type AIService } from "@/server/ai/ai.service";

import { researchPlanSchema } from "./planning.schema";
import { buildResearchPlanningPrompts } from "./planning.prompts";

/**
 * The planning service only depends on the public AI service interface.
 * This allows us to inject a real or mock-backed AIService.
 */
export type PlanningAIService = Pick<AIService, "generateObject">;

export interface GenerateResearchPlanOptions {
  ai?: PlanningAIService;
}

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

  const result = await ai.generateObject({
    systemPrompt: prompts.systemPrompt,
    userPrompt: prompts.userPrompt,
    schema: researchPlanSchema,
  });

  return {
    researchId: research.id,
    plan: result.output,
    model: result.model,
    usage: result.usage,
    promptVersion: "1.0.0",
  };
}
