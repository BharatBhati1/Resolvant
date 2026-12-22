import { describe, it, expect, vi, beforeEach } from "vitest";
import z from "zod";
import { AIService } from "@/server/ai/ai.service";
import type { AIProvider } from "@/server/ai/types/ai-provider";

vi.mock("@/server/ai/ai.factory", () => ({
  createAIProvider: vi.fn(),
}));

vi.mock("@/server/ai/schemas/ai-output.schema", () => ({
  validateAIOutput: vi.fn(),
}));

import { createAIProvider } from "@/server/ai/ai.factory";
import { validateAIOutput } from "@/server/ai/schemas/ai-output.schema";

const TestSchema = z.object({
  title: z.string(),
  score: z.number(),
});

const validOutput = { title: "Research Plan", score: 87 };

function createMockProvider(overrides: Partial<AIProvider> = {}): AIProvider {
  return {
    generateObject: vi.fn().mockResolvedValue({
      output: validOutput,
      model: "gemini-2.0-flash",
      usage: { inputTokens: 120, outputTokens: 45 },
    }),
    ...overrides,
  } as AIProvider;
}

describe("AIService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // 1. Valid structured output
  it("returns validated output on success", async () => {
    const provider = createMockProvider();
    vi.mocked(validateAIOutput).mockReturnValue(validOutput);

    const service = new AIService({ provider });

    const result = await service.generateObject({
      systemPrompt: "You are a research assistant.",
      userPrompt: "Plan a study.",
      schema: TestSchema,
    });

    expect(result.output).toEqual(validOutput);
    expect(provider.generateObject).toHaveBeenCalledWith({
      systemPrompt: "You are a research assistant.",
      userPrompt: "Plan a study.",
      schema: TestSchema,
    });
  });

  // 2. Invalid structured output
  it("throws when validateAIOutput rejects the output", async () => {
    const provider = createMockProvider();
    vi.mocked(validateAIOutput).mockImplementation(() => {
      throw new Error("Validation failed: expected number, got string");
    });

    const service = new AIService({ provider });

    await expect(
      service.generateObject({
        systemPrompt: "sys",
        userPrompt: "user",
        schema: TestSchema,
      }),
    ).rejects.toThrow("Validation failed: expected number, got string");
  });

  // 3. Provider failure propagation
  it("propagates errors from the provider", async () => {
    const provider = createMockProvider({
      generateObject: vi
        .fn()
        .mockRejectedValue(new Error("Gemini API returned 503")),
    });

    const service = new AIService({ provider });

    await expect(
      service.generateObject({
        systemPrompt: "sys",
        userPrompt: "user",
        schema: TestSchema,
      }),
    ).rejects.toThrow("Gemini API returned 503");
  });

  // 4. Missing token usage
  it("defaults usage to empty object when provider omits it", async () => {
    const provider = createMockProvider({
      generateObject: vi.fn().mockResolvedValue({
        output: validOutput,
        model: "gemini-2.0-flash",
        // no usage field
      }),
    });
    vi.mocked(validateAIOutput).mockReturnValue(validOutput);

    const service = new AIService({ provider });

    const result = await service.generateObject({
      systemPrompt: "sys",
      userPrompt: "user",
      schema: TestSchema,
    });

    expect(result.usage).toEqual({});
  });

  // 5. Custom provider injection
  it("uses the injected provider and does not call createAIProvider", async () => {
    const customProvider = createMockProvider();
    vi.mocked(validateAIOutput).mockReturnValue(validOutput);

    const service = new AIService({ provider: customProvider });

    await service.generateObject({
      systemPrompt: "sys",
      userPrompt: "user",
      schema: TestSchema,
    });

    expect(createAIProvider).not.toHaveBeenCalled();
    expect(customProvider.generateObject).toHaveBeenCalledTimes(1);
  });

  // 6. Correct model information
  it("returns the model name from the provider response", async () => {
    const provider = createMockProvider({
      generateObject: vi.fn().mockResolvedValue({
        output: validOutput,
        model: "openrouter/anthropic/claude-3.5-sonnet",
        usage: { inputTokens: 50, outputTokens: 120 },
      }),
    });
    vi.mocked(validateAIOutput).mockReturnValue(validOutput);

    const service = new AIService({ provider });

    const result = await service.generateObject({
      systemPrompt: "sys",
      userPrompt: "user",
      schema: TestSchema,
    });

    expect(result.model).toBe("openrouter/anthropic/claude-3.5-sonnet");
  });
});
