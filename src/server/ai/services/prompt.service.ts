import "server-only";

import { generateObject } from "./ai.service";
import type { AIPrompt } from "../prompts/prompt.types";
import { AppError } from "@/server/errors";
import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ERROR_STATUS } from "@/lib/errors/error-status";

export async function executePrompt<TInput, TOutput>(
  prompt: AIPrompt<TInput, TOutput>,
  input: TInput,
  options?: {
    model?: string;
    temperature?: number;
    maxOutputTokens?: number;
    signal?: AbortSignal;
  },
) {
  const validatedInput = prompt.inputSchema.safeParse(input);

  if (!validatedInput.success) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      statusCode: ERROR_STATUS.VALIDATION_ERROR,
      message: `Invalid input for prompt "${prompt.id}".`,
      cause: validatedInput.error,
    });
  }

  return generateObject({
    systemPrompt: prompt.systemPrompt,
    userPrompt: prompt.buildUserPrompt(validatedInput.data),
    schema: prompt.outputSchema,
    ...options,
  });
}
