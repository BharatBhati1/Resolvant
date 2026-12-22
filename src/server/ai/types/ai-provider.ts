import type z from "zod";

export interface AIUsage {
  inputTokens?: number;
  outputTokens?: number;
}

export interface AIProviderResponse {
  output: unknown;

  model: string;

  usage?: AIUsage;
}

export interface GenerateObjectParams<T> {
  systemPrompt: string;

  userPrompt: string;

  schema: z.ZodType<T>;
}

export interface AIProvider {
  generateObject<T>(
    params: GenerateObjectParams<T>,
  ): Promise<AIProviderResponse>;
}
