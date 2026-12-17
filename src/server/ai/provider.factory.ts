import "server-only";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ERROR_STATUS } from "@/lib/errors/error-status";
import { getServerEnv, type ServerEnv } from "@/server/config/env";
import { AppError } from "@/server/errors/app-error";

import type { LLMProvider } from "./provider.interface";
import { MockLLMProvider } from "./providers/mock.provider";

type LLMProviderConfig = Pick<ServerEnv, "NODE_ENV" | "LLM_PROVIDER">;

/**
 * Creates an LLM provider based on application configuration.
 */
export function createLLMProvider(config: LLMProviderConfig): LLMProvider {
  if (config.NODE_ENV === "production" && config.LLM_PROVIDER === "mock") {
    throw new AppError({
      code: ERROR_CODES.SERVICE_UNAVAILABLE,
      statusCode: ERROR_STATUS.SERVICE_UNAVAILABLE,
      message: "Mock LLM provider is not allowed in production.",
    });
  }

  switch (config.LLM_PROVIDER) {
    case "mock":
      return new MockLLMProvider();

    case "gemini":
      throw new AppError({
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
        statusCode: ERROR_STATUS.SERVICE_UNAVAILABLE,
        message: "Gemini provider has not been implemented yet.",
      });

    case "openrouter":
      throw new AppError({
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
        statusCode: ERROR_STATUS.SERVICE_UNAVAILABLE,
        message: "OpenRouter provider has not been implemented yet.",
      });

    default: {
      const unsupportedProvider: never = config.LLM_PROVIDER;
      throw new Error(`Unsupported LLM provider: ${unsupportedProvider}`);
    }
  }
}

/**
 * Returns one provider instance per application process.
 */
let providerInstance: LLMProvider | undefined;

export function getLLMProvider(): LLMProvider {
  if (!providerInstance) {
    providerInstance = createLLMProvider(getServerEnv());
  }

  return providerInstance;
}
