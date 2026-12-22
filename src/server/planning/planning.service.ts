import "server-only";

import { AIService, aiService } from "@/server/ai/ai.service";

import { researchPlanSchema, type ResearchPlan } from "./planning.schema";

import {
  buildResearchSystemPrompt,
  buildResearchUserPrompt,
  type ResearchPromptInput,
} from "./planning.prompts";

export interface GenerateResearchPlanResult {
  plan: ResearchPlan;
  model: string;
  usage: {
    inputTokens?: number;
    outputTokens?: number;
  };
}

export interface PlanningServiceOptions {
  ai?: AIService;
}

export class PlanningService {
  private readonly ai: AIService;

  constructor(options: PlanningServiceOptions = {}) {
    this.ai = options.ai ?? aiService;
  }

  async generateResearchPlan(
    input: ResearchPromptInput,
  ): Promise<GenerateResearchPlanResult> {
    const result = await this.ai.generateObject({
      systemPrompt: buildResearchSystemPrompt(),
      userPrompt: buildResearchUserPrompt(input),
      schema: researchPlanSchema,
    });

    return {
      plan: result.output,
      model: result.model,
      usage: result.usage,
    };
  }
}

export const planningService = new PlanningService();

export const generateResearchPlan =
  planningService.generateResearchPlan.bind(planningService);
