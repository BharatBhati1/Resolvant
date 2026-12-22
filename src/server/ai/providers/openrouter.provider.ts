import { env } from "@/server/config/env";
import type {
  AIProvider,
  AIProviderResponse,
  GenerateObjectParams,
} from "../types/ai-provider";
import z from "zod";

interface OpenRouterProviderOptions {
  apiKey?: string;
  model?: string;
  fetcher?: typeof fetch;
}

interface OpenRouterResponse {
  model?: string;
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
  };
}

export class OpenRouterProvider implements AIProvider {
  private readonly apiKey: string;
  private readonly model: string;
  private readonly fetcher: typeof fetch;

  constructor(options: OpenRouterProviderOptions = {}) {
    const apiKey = options.apiKey ?? env.OPENROUTER_API_KEY;

    if (!apiKey) {
      throw new Error("OPENROUTER_API_KEY is not configured.");
    }

    this.apiKey = apiKey;
    this.model = options.model ?? env.OPENROUTER_MODEL;
    this.fetcher = options.fetcher ?? fetch;
  }

  async generateObject<T>(
    params: GenerateObjectParams<T>,
  ): Promise<AIProviderResponse> {
    try {
      const response = await this.fetcher(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: this.model,

            messages: [
              {
                role: "system",
                content: params.systemPrompt,
              },
              {
                role: "user",
                content: params.userPrompt,
              },
            ],

            response_format: {
              type: "json_schema",
              json_schema: {
                name: "structured_response",
                strict: true,
                schema: z.toJSONSchema(params.schema, {
                  target: "draft-07",
                }),
              },
            },

            stream: false,
          }),
          signal: AbortSignal.timeout(30_000),
        },
      );

      if (!response.ok) {
        throw new Error(
          `OpenRouter API request failed with status ${response.status}.`,
        );
      }

      const data = (await response.json()) as OpenRouterResponse;

      const content = data.choices?.[0]?.message?.content;

      if (typeof content !== "string" || !content.trim()) {
        throw new Error("OpenRouter returned an empty response.");
      }

      let output: unknown;

      try {
        output = JSON.parse(content);
      } catch {
        throw new Error("OpenRouter returned invalid JSON.");
      }

      return {
        output,
        model: data.model ?? this.model,
        usage: {
          inputTokens: data.usage?.prompt_tokens ?? 0,
          outputTokens: data.usage?.completion_tokens ?? 0,
        },
      };
    } catch (error) {
      throw new Error("OpenRouter generation failed.", {
        cause: error,
      });
    }
  }
}
