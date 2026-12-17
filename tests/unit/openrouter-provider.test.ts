import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";

import { OpenRouterProvider } from "@/server/ai/providers/openrouter.provider";
import type { LLMRequest } from "@/server/ai/types";

const mockFetch = vi.fn();

const defaultRequest: LLMRequest = {
  messages: [
    { role: "system", content: "You are a helpful assistant." },
    { role: "user", content: "Explain TypeScript." },
  ],
};

function createProvider(
  options: {
    apiKey?: string;
    model?: string;
    timeoutMs?: number;
  } = {},
) {
  return new OpenRouterProvider({
    apiKey: options.apiKey ?? "test-openrouter-api-key",
    model: options.model,
    timeoutMs: options.timeoutMs,
  });
}

function createResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function createSuccessResponse(overrides: Record<string, unknown> = {}) {
  return {
    id: "test-completion-id",
    model: "z-ai/glm-5.3:free",
    choices: [
      {
        message: {
          content: "TypeScript is a typed superset of JavaScript.",
        },
        finish_reason: "stop",
      },
    ],
    usage: {
      prompt_tokens: 20,
      completion_tokens: 12,
      total_tokens: 32,
    },
    ...overrides,
  };
}

async function expectAppError(promise: Promise<unknown>, code: string) {
  try {
    await promise;
    expect.fail("Expected an AppError to be thrown.");
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(code);
  }
}

describe("OpenRouterProvider", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch);
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  describe("constructor", () => {
    it("throws when API key is empty", () => {
      expect(() => createProvider({ apiKey: "" })).toThrow(AppError);
    });

    it("throws when API key contains only whitespace", () => {
      expect(() => createProvider({ apiKey: "   " })).toThrow(AppError);
    });

    it("uses openrouter/free as the default model", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(createSuccessResponse()));

      const provider = createProvider();

      await provider.generate(defaultRequest);

      const [, options] = mockFetch.mock.calls[0];

      const body = JSON.parse(options.body);

      expect(body.model).toBe("openrouter/free");
    });

    it("accepts a custom free model", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(createSuccessResponse()));

      const provider = createProvider({
        model: "z-ai/glm-5.3:free",
      });

      await provider.generate(defaultRequest);

      const [, options] = mockFetch.mock.calls[0];

      expect(JSON.parse(options.body).model).toBe("z-ai/glm-5.3:free");
    });

    it("rejects a paid model", () => {
      expect(() =>
        createProvider({
          model: "openai/gpt-4o",
        }),
      ).toThrow(AppError);
    });

    it("rejects a model that does not use the free suffix", () => {
      expect(() =>
        createProvider({
          model: "z-ai/glm-5.3",
        }),
      ).toThrow(AppError);
    });
  });

  describe("generate", () => {
    it("generates a successful response", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(createSuccessResponse()));

      const provider = createProvider();

      const result = await provider.generate(defaultRequest);

      expect(result.text).toBe("TypeScript is a typed superset of JavaScript.");

      expect(result.provider).toBe("openrouter");
      expect(result.model).toBe("z-ai/glm-5.3:free");
      expect(result.finishReason).toBe("stop");
      expect(result.durationMs).toBeGreaterThanOrEqual(0);

      expect(result.usage).toEqual({
        inputTokens: 20,
        outputTokens: 12,
        totalTokens: 32,
      });
    });

    it("sends the correct API endpoint", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(createSuccessResponse()));

      const provider = createProvider();

      await provider.generate(defaultRequest);

      expect(mockFetch).toHaveBeenCalledWith(
        "https://openrouter.ai/api/v1/chat/completions",
        expect.objectContaining({
          method: "POST",
        }),
      );
    });

    it("sends the correct authentication header", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(createSuccessResponse()));

      const provider = createProvider({
        apiKey: "my-secret-key",
      });

      await provider.generate(defaultRequest);

      const [, options] = mockFetch.mock.calls[0];

      expect(options.headers).toEqual({
        "Content-Type": "application/json",
        Authorization: "Bearer my-secret-key",
      });
    });

    it("sends messages in OpenAI-compatible format", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(createSuccessResponse()));

      const provider = createProvider();

      await provider.generate(defaultRequest);

      const [, options] = mockFetch.mock.calls[0];

      const body = JSON.parse(options.body);

      expect(body.messages).toEqual([
        {
          role: "system",
          content: "You are a helpful assistant.",
        },
        {
          role: "user",
          content: "Explain TypeScript.",
        },
      ]);
    });

    it("passes generation configuration", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(createSuccessResponse()));

      const provider = createProvider();

      await provider.generate({
        ...defaultRequest,
        temperature: 0.7,
        maxOutputTokens: 500,
      });

      const [, options] = mockFetch.mock.calls[0];

      const body = JSON.parse(options.body);

      expect(body.temperature).toBe(0.7);
      expect(body.max_tokens).toBe(500);
    });

    it("does not send undefined generation configuration", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(createSuccessResponse()));

      const provider = createProvider();

      await provider.generate(defaultRequest);

      const [, options] = mockFetch.mock.calls[0];

      const body = JSON.parse(options.body);

      expect(body).not.toHaveProperty("temperature");
      expect(body).not.toHaveProperty("max_tokens");
    });

    it("rejects paid model overrides", async () => {
      const provider = createProvider();

      await expectAppError(
        provider.generate({
          ...defaultRequest,
          model: "openai/gpt-4o",
        }),
        ERROR_CODES.AI_PROVIDER_ERROR,
      );

      expect(mockFetch).not.toHaveBeenCalled();
    });

    it("accepts free model overrides", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(createSuccessResponse()));

      const provider = createProvider();

      await provider.generate({
        ...defaultRequest,
        model: "google/gemma-4-31b-it:free",
      });

      const [, options] = mockFetch.mock.calls[0];

      expect(JSON.parse(options.body).model).toBe("google/gemma-4-31b-it:free");
    });

    it("handles missing usage metadata", async () => {
      const response = createSuccessResponse();
      delete (response as { usage?: unknown }).usage;

      mockFetch.mockResolvedValueOnce(createResponse(response));

      const provider = createProvider();

      const result = await provider.generate(defaultRequest);

      expect(result.usage).toBeUndefined();
    });

    it("uses the actual returned model name", async () => {
      mockFetch.mockResolvedValueOnce(
        createResponse(
          createSuccessResponse({
            model: "nvidia/nemotron-3.5-lightning:free",
          }),
        ),
      );

      const provider = createProvider();

      const result = await provider.generate(defaultRequest);

      expect(result.model).toBe("nvidia/nemotron-3.5-lightning:free");
    });

    it("throws when OpenRouter returns an empty response", async () => {
      mockFetch.mockResolvedValueOnce(
        createResponse({
          choices: [
            {
              message: {
                content: "",
              },
            },
          ],
        }),
      );

      const provider = createProvider();

      await expectAppError(
        provider.generate(defaultRequest),
        ERROR_CODES.AI_INVALID_RESPONSE,
      );
    });

    it("throws when OpenRouter returns an invalid response", async () => {
      mockFetch.mockResolvedValueOnce(createResponse(null));

      const provider = createProvider();

      await expectAppError(
        provider.generate(defaultRequest),
        ERROR_CODES.AI_INVALID_RESPONSE,
      );
    });
  });

  describe("HTTP errors", () => {
    it("handles rate-limit errors", async () => {
      mockFetch.mockResolvedValueOnce(createResponse({}, 429));

      const provider = createProvider();

      await expectAppError(
        provider.generate(defaultRequest),
        ERROR_CODES.AI_RATE_LIMIT_EXCEEDED,
      );
    });

    it("handles server errors", async () => {
      mockFetch.mockResolvedValueOnce(createResponse({}, 500));

      const provider = createProvider();

      await expectAppError(
        provider.generate(defaultRequest),
        ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
      );
    });

    it("handles authentication errors", async () => {
      mockFetch.mockResolvedValueOnce(createResponse({}, 401));

      const provider = createProvider();

      await expectAppError(
        provider.generate(defaultRequest),
        ERROR_CODES.AI_PROVIDER_ERROR,
      );
    });

    it("handles forbidden errors", async () => {
      mockFetch.mockResolvedValueOnce(createResponse({}, 403));

      const provider = createProvider();

      await expectAppError(
        provider.generate(defaultRequest),
        ERROR_CODES.AI_PROVIDER_ERROR,
      );
    });

    it("handles other client errors", async () => {
      mockFetch.mockResolvedValueOnce(createResponse({}, 400));

      const provider = createProvider();

      await expectAppError(
        provider.generate(defaultRequest),
        ERROR_CODES.AI_PROVIDER_ERROR,
      );
    });
  });

  describe("timeouts and cancellation", () => {
    it("handles request timeout", async () => {
      vi.useFakeTimers();

      mockFetch.mockImplementationOnce(
        (_url: string, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener(
              "abort",
              () => reject(new Error("Aborted")),
              { once: true },
            );
          }),
      );

      const provider = createProvider({
        timeoutMs: 1000,
      });

      const promise = provider.generate(defaultRequest);

      const assertion = expectAppError(promise, ERROR_CODES.AI_TIMEOUT);

      await vi.advanceTimersByTimeAsync(1000);

      await assertion;
    });

    it("supports request cancellation", async () => {
      mockFetch.mockImplementationOnce(
        (_url: string, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener(
              "abort",
              () => reject(new Error("Aborted")),
              { once: true },
            );
          }),
      );

      const provider = createProvider();

      const controller = new AbortController();

      const promise = provider.generate({
        ...defaultRequest,
        signal: controller.signal,
      });

      controller.abort(new Error("User cancelled request."));

      await expect(promise).rejects.toThrow("User cancelled request.");
    });

    it("does not call fetch when request is already aborted", async () => {
      const provider = createProvider();

      const controller = new AbortController();

      controller.abort(new Error("Already aborted."));

      await expect(
        provider.generate({
          ...defaultRequest,
          signal: controller.signal,
        }),
      ).rejects.toThrow("Already aborted.");

      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe("network errors", () => {
    it("handles network failures", async () => {
      mockFetch.mockRejectedValueOnce(new Error("Network unavailable"));

      const provider = createProvider();

      await expectAppError(
        provider.generate(defaultRequest),
        ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
      );
    });
  });
});
