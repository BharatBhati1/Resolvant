import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ERROR_STATUS } from "@/lib/errors/error-status";
import { AppError } from "@/server/errors/app-error";

import type { LLMProvider } from "../provider.interface";
import type { LLMRequest, LLMResponse } from "../types";

interface GeminiProviderOptions {
  apiKey: string;
  model?: string;
  timeoutMs?: number;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
  error?: {
    message?: string;
  };
}

export class GeminiProvider implements LLMProvider {
  readonly name = "gemini";

  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(private readonly options: GeminiProviderOptions) {
    if (!options.apiKey.trim()) {
      throw new AppError({
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
        statusCode: ERROR_STATUS.SERVICE_UNAVAILABLE,
        message: "Gemini API key is not configured.",
      });
    }

    this.model = options.model ?? "gemini-2.5-flash";
    this.timeoutMs = options.timeoutMs ?? 30_000;
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const startTime = Date.now();

    const controller = new AbortController();
    let timedOut = false;

    const onAbort = () => {
      controller.abort(request.signal?.reason);
    };

    request.signal?.addEventListener("abort", onAbort, { once: true });

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, this.timeoutMs);

    try {
      if (request.signal?.aborted) {
        throw request.signal.reason ?? new Error("Request aborted.");
      }

      const systemMessages = request.messages
        .filter((message) => message.role === "system")
        .map((message) => message.content);

      const contents = request.messages
        .filter((message) => message.role !== "system")
        .map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content }],
        }));

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": this.options.apiKey,
          },
          body: JSON.stringify({
            contents,
            ...(systemMessages.length > 0 && {
              systemInstruction: {
                parts: [{ text: systemMessages.join("\n\n") }],
              },
            }),
            generationConfig: {
              ...(request.temperature !== undefined && {
                temperature: request.temperature,
              }),
              ...(request.maxOutputTokens !== undefined && {
                maxOutputTokens: request.maxOutputTokens,
              }),
            },
          }),
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        await this.handleHttpError(response);
      }

      const data: unknown = await response.json();

      if (!this.isGeminiResponse(data)) {
        throw new AppError({
          code: ERROR_CODES.AI_INVALID_RESPONSE,
          statusCode: ERROR_STATUS.AI_INVALID_RESPONSE,
          message: "Gemini returned an invalid response.",
        });
      }

      const candidate = data.candidates?.[0];

      const text = candidate?.content?.parts
        ?.map((part) => part.text ?? "")
        .join("");

      if (!text) {
        throw new AppError({
          code: ERROR_CODES.AI_INVALID_RESPONSE,
          statusCode: ERROR_STATUS.AI_INVALID_RESPONSE,
          message: "Gemini returned an empty response.",
        });
      }

      const usage = data.usageMetadata;

      return {
        text,
        provider: this.name,
        model: this.model,
        usage: usage
          ? {
              inputTokens: usage.promptTokenCount,
              outputTokens: usage.candidatesTokenCount,
              totalTokens: usage.totalTokenCount,
            }
          : undefined,
        finishReason: candidate?.finishReason,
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
          message: "Gemini request timed out.",
          cause: error,
        });
      }

      if (request.signal?.aborted) {
        throw request.signal.reason ?? error;
      }

      throw new AppError({
        code: ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
        statusCode: ERROR_STATUS.AI_PROVIDER_UNAVAILABLE,
        message: "Unable to connect to Gemini.",
        cause: error,
      });
    } finally {
      clearTimeout(timer);
      request.signal?.removeEventListener("abort", onAbort);
    }
  }

  private async handleHttpError(response: Response): Promise<never> {
    const status = response.status;

    if (status === 429) {
      throw new AppError({
        code: ERROR_CODES.AI_RATE_LIMIT_EXCEEDED,
        statusCode: ERROR_STATUS.AI_RATE_LIMIT_EXCEEDED,
        message: "Gemini rate limit exceeded.",
      });
    }

    if (status >= 500) {
      throw new AppError({
        code: ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
        statusCode: ERROR_STATUS.AI_PROVIDER_UNAVAILABLE,
        message: "Gemini service is temporarily unavailable.",
      });
    }

    throw new AppError({
      code: ERROR_CODES.AI_PROVIDER_ERROR,
      statusCode: ERROR_STATUS.AI_PROVIDER_ERROR,
      message:
        status === 401 || status === 403
          ? "Gemini authentication failed. Check your API key."
          : `Gemini rejected the request (HTTP ${status}).`,
    });
  }

  private isGeminiResponse(data: unknown): data is GeminiResponse {
    return typeof data === "object" && data !== null;
  }
}
