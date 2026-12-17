import { describe, expect, it } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { MockLLMProvider } from "@/server/ai/providers/mock.provider";
import { createLLMProvider } from "@/server/ai/provider.factory";

describe("LLM provider factory", () => {
  it("should create the mock provider in development", () => {
    const provider = createLLMProvider({
      NODE_ENV: "development",
      LLM_PROVIDER: "mock",
      GEMINI_MODEL: "gemini-2.5-flash",
      OPENROUTER_MODEL: "openrouter/free",
    });

    expect(provider).toBeInstanceOf(MockLLMProvider);
    expect(provider.name).toBe("mock");
  });

  it("should create the mock provider in test", () => {
    const provider = createLLMProvider({
      NODE_ENV: "test",
      LLM_PROVIDER: "mock",
      GEMINI_MODEL: "gemini-2.5-flash",
      OPENROUTER_MODEL: "openrouter/free",
    });

    expect(provider).toBeInstanceOf(MockLLMProvider);
  });

  it("should reject the mock provider in production", () => {
    expect(() =>
      createLLMProvider({
        NODE_ENV: "production",
        LLM_PROVIDER: "mock",
        GEMINI_MODEL: "gemini-2.5-flash",
        OPENROUTER_MODEL: "openrouter/free",
      }),
    ).toThrow(
      expect.objectContaining({
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
      }),
    );
  });

  it("should reject Gemini until implemented", () => {
    expect(() =>
      createLLMProvider({
        NODE_ENV: "development",
        LLM_PROVIDER: "gemini",
        GEMINI_MODEL: "gemini-2.5-flash",
        OPENROUTER_MODEL: "openrouter/free",
      }),
    ).toThrow(
      expect.objectContaining({
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
      }),
    );
  });

  it("should reject OpenRouter until implemented", () => {
    expect(() =>
      createLLMProvider({
        NODE_ENV: "development",
        LLM_PROVIDER: "openrouter",
        GEMINI_MODEL: "gemini-2.5-flash",
        OPENROUTER_MODEL: "openrouter/free",
      }),
    ).toThrow(
      expect.objectContaining({
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
      }),
    );
  });
});
