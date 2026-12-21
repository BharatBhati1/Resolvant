import "server-only";

import z from "zod";
import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ERROR_STATUS } from "@/lib/errors/error-status";
import { AppError } from "@/server/errors/app-error";
import { getLLMProvider } from "../provider.factory";
import type { LLMUsage } from "../types";

export interface GenerateObjectParams<T extends z.ZodType> {
  systemPrompt: string;
  userPrompt: string;
  schema: T;
  model?: string;
  temperature?: number;
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export interface GenerateObjectResult<T> {
  data: T;
  model: string;
  provider: string;
  usage?: LLMUsage;
  durationMs: number;
}

export async function generateObject<T extends z.ZodType>(
  params: GenerateObjectParams<T>,
): Promise<GenerateObjectResult<z.infer<T>>> {
  const {
    systemPrompt,
    userPrompt,
    schema,
    model,
    temperature = 0.2,
    maxOutputTokens = 4096,
    signal,
  } = params;

  if (!systemPrompt.trim() || !userPrompt.trim()) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      statusCode: ERROR_STATUS.VALIDATION_ERROR,
      message: "System prompt and user prompt are required.",
    });
  }

  const provider = getLLMProvider();

  const response = await provider.generate({
    messages: [
      {
        role: "system",
        content: [
          systemPrompt,
          "Return only valid JSON. Do not include Markdown code fences.",
        ].join("\n\n"),
      },
      {
        role: "user",
        content: userPrompt,
      },
    ],
    model,
    temperature,
    maxOutputTokens,
    signal,
  });

  let parsed: unknown;

  try {
    parsed = JSON.parse(response.text);
  } catch (error) {
    throw new AppError({
      code: ERROR_CODES.AI_INVALID_RESPONSE,
      statusCode: ERROR_STATUS.AI_INVALID_RESPONSE,
      message: "AI provider returned invalid JSON.",
      cause: error,
    });
  }

  const validation = schema.safeParse(parsed);

  if (!validation.success) {
    throw new AppError({
      code: ERROR_CODES.AI_INVALID_RESPONSE,
      statusCode: ERROR_STATUS.AI_INVALID_RESPONSE,
      message: "AI response does not match the expected schema.",
      cause: validation.error,
    });
  }

  return {
    data: validation.data,
    model: response.model,
    provider: response.provider,
    usage: response.usage,
    durationMs: response.durationMs,
  };
}
