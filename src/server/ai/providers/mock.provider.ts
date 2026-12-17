import { ERROR_CODES } from "@/lib/errors/error-codes";
import { ERROR_STATUS } from "@/lib/errors/error-status";
import { AppError } from "@/server/errors/app-error";

import type { LLMProvider } from "../provider.interface";
import type { LLMRequest, LLMResponse } from "../types";

type MockFailureCode =
  | typeof ERROR_CODES.AI_PROVIDER_ERROR
  | typeof ERROR_CODES.AI_PROVIDER_UNAVAILABLE
  | typeof ERROR_CODES.AI_RATE_LIMIT_EXCEEDED
  | typeof ERROR_CODES.AI_TIMEOUT
  | typeof ERROR_CODES.AI_INVALID_RESPONSE;

export interface MockLLMProviderOptions {
  responseText?: string;
  model?: string;
  delayMs?: number;
  failure?: {
    code: MockFailureCode;
    message: string;
  };
}

export class MockLLMProvider implements LLMProvider {
  readonly name = "mock";

  constructor(private readonly options: MockLLMProviderOptions = {}) {
    if (
      options.delayMs !== undefined &&
      (!Number.isFinite(options.delayMs) || options.delayMs < 0)
    ) {
      throw new RangeError("Mock delay must be a non-negative number.");
    }
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const startTime = Date.now();

    this.throwIfAborted(request.signal);

    if (this.options.delayMs) {
      await this.wait(this.options.delayMs, request.signal);
    }

    this.throwIfAborted(request.signal);

    if (this.options.failure) {
      const { code, message } = this.options.failure;

      throw new AppError({
        code,
        message,
        statusCode: ERROR_STATUS[code],
      });
    }

    const text = this.options.responseText ?? "This is a mock LLM response.";

    return {
      text,
      provider: this.name,
      model: request.model ?? this.options.model ?? "mock-model",
      usage: {
        inputTokens: 0,
        outputTokens: 0,
        totalTokens: 0,
      },
      finishReason: "stop",
      durationMs: Date.now() - startTime,
    };
  }

  private throwIfAborted(signal?: AbortSignal): void {
    if (signal?.aborted) {
      throw signal.reason ?? new Error("LLM request was aborted.");
    }
  }

  private wait(delayMs: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) {
        reject(signal.reason ?? new Error("LLM request was aborted."));
        return;
      }

      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", onAbort);
        resolve();
      }, delayMs);

      const onAbort = () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onAbort);

        reject(signal?.reason ?? new Error("LLM request was aborted."));
      };

      signal?.addEventListener("abort", onAbort, { once: true });
    });
  }
}
