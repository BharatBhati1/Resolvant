import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ERROR_STATUS } from "@/lib/errors/error-status";
import { AppError } from "@/server/errors/app-error";

import type { LLMProvider } from "../provider.interface";
import type { LLMRequest, LLMResponse } from "../types";

interface OpenRouterProviderOptions {
  apiKey: string;
  model?: string;
  timeoutMs?: number;
}

interface OpenRouterResponse {
  id?: string;
  model?: string;
  choices?: Array<{
    message?: {
      content?: string | null;
    };
    finish_reason?: string | null;
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: {
    message?: string;
  };
}

export class OpenRouterProvider implements LLMProvider {
  readonly name = "openrouter";

  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(private readonly options: OpenRouterProviderOptions) {
    if (!options.apiKey.trim()) {
      throw new AppError({
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
        statusCode: ERROR_STATUS.SERVICE_UNAVAILABLE,
        message: "OpenRouter API key is not configured.",
      });
    }

    this.model = options.model ?? "openrouter/free";
    this.timeoutMs = options.timeoutMs ?? 30_000;

    this.validateFreeModel(this.model);
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const startTime = Date.now();
    const model = request.model ?? this.model;

    // Never allow a request to override the free-model restriction.
    this.validateFreeModel(model);

    const controller = new AbortController();
    let timedOut = false;

    const onAbort = () => {
      controller.abort(request.signal?.reason);
    };

    request.signal?.addEventListener("abort", onAbort, {
      once: true,
    });

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.timeoutMs);

    try {
      if (request.signal?.aborted) {
        throw request.signal.reason ?? new Error("Request aborted.");
      }

      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${this.options.apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: request.messages.map((message) => ({
              role: message.role,
              content: message.content,
            })),
            ...(request.temperature !== undefined && {
              temperature: request.temperature,
            }),
            ...(request.maxOutputTokens !== undefined && {
              max_tokens: request.maxOutputTokens,
            }),
          }),
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        await this.handleHttpError(response);
      }

      const data: unknown = await response.json();

      if (!this.isOpenRouterResponse(data)) {
        throw new AppError({
          code: ERROR_CODES.AI_INVALID_RESPONSE,
          statusCode: ERROR_STATUS.AI_INVALID_RESPONSE,
          message: "OpenRouter returned an invalid response.",
        });
      }

      const choice = data.choices?.[0];
      const text = choice?.message?.content;

      if (typeof text !== "string" || !text.trim()) {
        throw new AppError({
          code: ERROR_CODES.AI_INVALID_RESPONSE,
          statusCode: ERROR_STATUS.AI_INVALID_RESPONSE,
          message: "OpenRouter returned an empty response.",
        });
      }

      const usage = data.usage;

      return {
        text,
        provider: this.name,
        model: data.model ?? model,
        usage: usage
          ? {
              inputTokens: usage.prompt_tokens,
              outputTokens: usage.completion_tokens,
              totalTokens: usage.total_tokens,
            }
          : undefined,
        finishReason: choice?.finish_reason ?? undefined,
        durationMs: Date.now() - startTime,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if (timedOut) {
        throw new AppError({
          code: ERROR_CODES.AI_TIMEOUT,
          statusCode: ERROR_STATUS.AI_TIMEOUT,
          message: "OpenRouter request timed out.",
          cause: error,
        });
      }

      if (request.signal?.aborted) {
        throw request.signal.reason ?? error;
      }

      throw new AppError({
        code: ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
        statusCode: ERROR_STATUS.AI_PROVIDER_UNAVAILABLE,
        message: "Unable to connect to OpenRouter.",
        cause: error,
      });
    } finally {
      clearTimeout(timer);
      request.signal?.removeEventListener("abort", onAbort);
    }
  }

  private validateFreeModel(model: string): void {
    if (model !== "openrouter/free" && !model.endsWith(":free")) {
      throw new AppError({
        code: ERROR_CODES.AI_PROVIDER_ERROR,
        statusCode: ERROR_STATUS.AI_PROVIDER_ERROR,
        message: "Only free OpenRouter models are allowed.",
      });
    }
  }

  private async handleHttpError(response: Response): Promise<never> {
    const status = response.status;

    if (status === 429) {
      throw new AppError({
        code: ERROR_CODES.AI_RATE_LIMIT_EXCEEDED,
        statusCode: ERROR_STATUS.AI_RATE_LIMIT_EXCEEDED,
        message: "OpenRouter rate limit exceeded.",
      });
    }

    if (status >= 500) {
      throw new AppError({
        code: ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
        statusCode: ERROR_STATUS.AI_PROVIDER_UNAVAILABLE,
        message: "OpenRouter service is temporarily unavailable.",
      });
    }

    throw new AppError({
      code: ERROR_CODES.AI_PROVIDER_ERROR,
      statusCode: ERROR_STATUS.AI_PROVIDER_ERROR,
      message:
        status === 401 || status === 403
          ? "OpenRouter authentication failed. Check your API key."
          : `OpenRouter rejected the request (HTTP ${status}).`,
    });
  }

  private isOpenRouterResponse(data: unknown): data is OpenRouterResponse {
    return typeof data === "object" && data !== null;
  }
}
