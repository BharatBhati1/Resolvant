import "server-only";

import type { z } from "zod";
import { createAIProvider } from "./ai.factory";
import { validateAIOutput } from "./schemas/ai-output.schema";
import type { AIProvider } from "./types/ai-provider";

export interface AIServiceOptions {
  provider?: AIProvider;
}

export interface GenerateAIObjectParams<T> {
  systemPrompt: string;
  userPrompt: string;
  schema: z.ZodType<T>;
}

export interface GenerateAIObjectResult<T> {
  output: T;
  model: string;
  usage: {
    inputTokens?: number;
    outputTokens?: number;
  };
}

export class AIService {
  private readonly provider: AIProvider;

  constructor(options: AIServiceOptions = {}) {
    this.provider = options.provider ?? createAIProvider();
  }

  async generateObject<T>(
    params: GenerateAIObjectParams<T>,
  ): Promise<GenerateAIObjectResult<T>> {
    const response = await this.provider.generateObject(params);

    const output = validateAIOutput(params.schema, response.output);

    return {
      output,
      model: response.model,
      usage: response.usage ?? {},
    };
  }
}

export const aiService = new AIService();
