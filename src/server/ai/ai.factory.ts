import { env } from "@/server/config/env";
import type { AIProvider } from "./types/ai-provider";
import { GeminiProvider } from "./providers/gemini.provider";
import { MockProvider } from "./providers/mock.provider";
import { OpenRouterProvider } from "./providers/openrouter.provider";

export function createAIProvider(): AIProvider {
  switch (env.LLM_PROVIDER) {
    case "mock":
      return new MockProvider();

    case "gemini":
      return new GeminiProvider();

    case "openrouter":
      return new OpenRouterProvider();

    default: {
      const provider: never = env.LLM_PROVIDER;

      throw new Error(`Unsupported AI provider: ${provider}`);
    }
  }
}
