import { describe, expect, it } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { MockLLMProvider } from "@/server/ai/providers/mock.provider";

describe("MockLLMProvider", () => {
  it("should return a default mock response", async () => {
    const provider = new MockLLMProvider();

    const result = await provider.generate({
      messages: [{ role: "user", content: "Hello" }],
    });

    expect(result.text).toBe("This is a mock LLM response.");
    expect(result.provider).toBe("mock");
    expect(result.model).toBe("mock-model");
    expect(result.usage?.totalTokens).toBe(0);
  });

  it("should return a configurable response", async () => {
    const provider = new MockLLMProvider({
      responseText: "Custom mock response",
    });

    const result = await provider.generate({
      messages: [{ role: "user", content: "Hello" }],
    });

    expect(result.text).toBe("Custom mock response");
  });

  it("should use the requested model when provided", async () => {
    const provider = new MockLLMProvider({
      model: "configured-model",
    });

    const result = await provider.generate({
      messages: [{ role: "user", content: "Hello" }],
      model: "requested-model",
    });

    expect(result.model).toBe("requested-model");
  });

  it("should simulate provider failures", async () => {
    const provider = new MockLLMProvider({
      failure: {
        code: ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
        message: "Simulated provider outage",
      },
    });

    await expect(
      provider.generate({
        messages: [{ role: "user", content: "Hello" }],
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.AI_PROVIDER_UNAVAILABLE,
      statusCode: 503,
    });
  });

  it("should support request cancellation", async () => {
    const controller = new AbortController();
    const provider = new MockLLMProvider({
      delayMs: 1000,
    });

    const request = provider.generate({
      messages: [{ role: "user", content: "Hello" }],
      signal: controller.signal,
    });

    controller.abort();

    await expect(request).rejects.toThrow();
  });

  it("should reject negative delays", () => {
    expect(() => new MockLLMProvider({ delayMs: -100 })).toThrow(RangeError);
  });
});
