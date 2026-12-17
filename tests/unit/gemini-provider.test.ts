import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";

import { GeminiProvider } from "@/server/ai/providers/gemini.provider";

const mockFetch = vi.fn();

const provider = new GeminiProvider({
  apiKey: "test-gemini-api-key",
  model: "gemini-2.5-flash",
  timeoutMs: 1000,
});

function createGeminiResponse(overrides: Record<string, unknown> = {}) {
  return {
    candidates: [
      {
        content: {
          parts: [{ text: "This is a Gemini response." }],
        },
        finishReason: "STOP",
      },
    ],
    usageMetadata: {
      promptTokenCount: 10,
      candidatesTokenCount: 20,
      totalTokenCount: 30,
    },
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function createRequest() {
  return {
    messages: [
      {
        role: "system" as const,
        content: "You are a research assistant.",
      },
      {
        role: "user" as const,
        content: "Explain workflow automation.",
      },
    ],
    temperature: 0.4,
    maxOutputTokens: 1000,
  };
}

describe("GeminiProvider", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", mockFetch);
    mockFetch.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe("constructor", () => {
    it("throws when API key is empty", () => {
      expect(
        () =>
          new GeminiProvider({
            apiKey: "",
          }),
      ).toThrow(AppError);
    });

    it("uses the default model when none is provided", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse(createGeminiResponse()));

      const gemini = new GeminiProvider({
        apiKey: "test-key",
      });

      const result = await gemini.generate(createRequest());

      expect(result.model).toBe("gemini-2.5-flash");
    });
  });

  describe("generate", () => {
    it("generates a successful response", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse(createGeminiResponse()));

      const result = await provider.generate(createRequest());

      expect(result).toMatchObject({
        text: "This is a Gemini response.",
        provider: "gemini",
        model: "gemini-2.5-flash",
        finishReason: "STOP",
        usage: {
          inputTokens: 10,
          outputTokens: 20,
          totalTokens: 30,
        },
      });

      expect(result.durationMs).toBeGreaterThanOrEqual(0);
    });

    it("sends the correct API endpoint and authentication header", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse(createGeminiResponse()));

      await provider.generate(createRequest());

      expect(mockFetch).toHaveBeenCalledOnce();

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];

      expect(url).toContain("models/gemini-2.5-flash:generateContent");

      expect(options.method).toBe("POST");

      expect(options.headers).toMatchObject({
        "Content-Type": "application/json",
        "x-goog-api-key": "test-gemini-api-key",
      });
    });

    it("converts system messages into systemInstruction", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse(createGeminiResponse()));

      await provider.generate(createRequest());

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];

      const body = JSON.parse(options.body as string);

      expect(body.systemInstruction).toEqual({
        parts: [
          {
            text: "You are a research assistant.",
          },
        ],
      });

      expect(body.contents).toHaveLength(1);
      expect(body.contents[0].role).toBe("user");
    });

    it("converts assistant messages into Gemini model messages", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse(createGeminiResponse()));

      await provider.generate({
        messages: [
          {
            role: "user",
            content: "Hello",
          },
          {
            role: "assistant",
            content: "Hi there",
          },
        ],
      });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];

      const body = JSON.parse(options.body as string);

      expect(body.contents).toEqual([
        {
          role: "user",
          parts: [{ text: "Hello" }],
        },
        {
          role: "model",
          parts: [{ text: "Hi there" }],
        },
      ]);
    });

    it("passes generation configuration", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse(createGeminiResponse()));

      await provider.generate(createRequest());

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];

      const body = JSON.parse(options.body as string);

      expect(body.generationConfig).toEqual({
        temperature: 0.4,
        maxOutputTokens: 1000,
      });
    });

    it("handles missing usage metadata", async () => {
      mockFetch.mockResolvedValueOnce(
        jsonResponse(
          createGeminiResponse({
            usageMetadata: undefined,
          }),
        ),
      );

      const result = await provider.generate(createRequest());

      expect(result.usage).toBeUndefined();
    });

    it("throws when Gemini returns an empty response", async () => {
      mockFetch.mockResolvedValueOnce(
        jsonResponse({
          candidates: [
            {
              content: {
                parts: [],
              },
            },
          ],
        }),
      );

      await expect(provider.generate(createRequest())).rejects.toMatchObject({
        code: ERROR_CODES.AI_INVALID_RESPONSE,
      });
    });

    it("throws when Gemini returns an invalid response", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse(null));

      await expect(provider.generate(createRequest())).rejects.toMatchObject({
        code: ERROR_CODES.AI_INVALID_RESPONSE,
      });
    });
  });

  describe("HTTP errors", () => {
    it("handles rate-limit errors", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse({}, 429));

      await expect(provider.generate(createRequest())).rejects.toMatchObject({
        code: ERROR_CODES.AI_RATE_LIMIT_EXCEEDED,
      });
    });

    it("handles server errors", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse({}, 500));

      await expect(provider.generate(createRequest())).rejects.toMatchObject({
        code: ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
      });
    });

    it("handles authentication errors", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse({}, 401));

      await expect(provider.generate(createRequest())).rejects.toMatchObject({
        code: ERROR_CODES.AI_PROVIDER_ERROR,
        message: "Gemini authentication failed. Check your API key.",
      });
    });

    it("handles forbidden errors", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse({}, 403));

      await expect(provider.generate(createRequest())).rejects.toMatchObject({
        code: ERROR_CODES.AI_PROVIDER_ERROR,
      });
    });

    it("handles other client errors", async () => {
      mockFetch.mockResolvedValueOnce(jsonResponse({}, 400));

      await expect(provider.generate(createRequest())).rejects.toMatchObject({
        code: ERROR_CODES.AI_PROVIDER_ERROR,
      });
    });
  });

  describe("timeouts and cancellation", () => {
    it("handles request timeout", async () => {
      const slowProvider = new GeminiProvider({
        apiKey: "test-key",
        timeoutMs: 20,
      });

      mockFetch.mockImplementationOnce(
        (_url: string, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              { once: true },
            );
          }),
      );

      await expect(
        slowProvider.generate(createRequest()),
      ).rejects.toMatchObject({
        code: ERROR_CODES.AI_TIMEOUT,
      });
    });

    it("supports request cancellation", async () => {
      const controller = new AbortController();

      mockFetch.mockImplementationOnce(
        (_url: string, options: RequestInit) =>
          new Promise((_resolve, reject) => {
            options.signal?.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              { once: true },
            );
          }),
      );

      const promise = provider.generate({
        ...createRequest(),
        signal: controller.signal,
      });

      controller.abort();

      await expect(promise).rejects.toThrow();
    });

    it("does not call fetch when request is already aborted", async () => {
      const controller = new AbortController();

      controller.abort();

      await expect(
        provider.generate({
          ...createRequest(),
          signal: controller.signal,
        }),
      ).rejects.toThrow();

      expect(mockFetch).not.toHaveBeenCalled();
    });
  });

  describe("network errors", () => {
    it("handles network failures", async () => {
      mockFetch.mockRejectedValueOnce(new TypeError("Network unavailable"));

      await expect(provider.generate(createRequest())).rejects.toMatchObject({
        code: ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
      });
    });
  });
});
