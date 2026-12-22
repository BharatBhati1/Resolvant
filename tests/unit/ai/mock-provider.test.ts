import { describe, expect, it } from "vitest";

import { MockProvider } from "@/server/ai/providers/mock.provider";

describe("MockProvider", () => {
  it("returns a default mock response", async () => {
    const provider = new MockProvider();

    const result = await provider.generateObject({
      systemPrompt: "Generate an object.",
      userPrompt: "Test input.",
      schema: undefined as never,
    });

    expect(result).toEqual({
      output: {},
      model: "mock-model",
      usage: {
        inputTokens: 0,
        outputTokens: 0,
      },
    });
  });

  it("returns a configured response", async () => {
    const mockResponse = {
      objective: "Compare automation platforms",
      topics: ["Architecture", "Pricing"],
    };

    const provider = new MockProvider({
      response: mockResponse,
    });

    const result = await provider.generateObject({
      systemPrompt: "Generate a research plan.",
      userPrompt: "Compare automation platforms.",
      schema: undefined as never,
    });

    expect(result.output).toEqual(mockResponse);
  });

  it("returns the configured model", async () => {
    const provider = new MockProvider({
      model: "custom-mock-model",
    });

    const result = await provider.generateObject({
      systemPrompt: "Test",
      userPrompt: "Test",
      schema: undefined as never,
    });

    expect(result.model).toBe("custom-mock-model");
  });

  it("returns configured usage metadata", async () => {
    const provider = new MockProvider({
      usage: {
        inputTokens: 100,
        outputTokens: 50,
      },
    });

    const result = await provider.generateObject({
      systemPrompt: "Test",
      userPrompt: "Test",
      schema: undefined as never,
    });

    expect(result.usage).toEqual({
      inputTokens: 100,
      outputTokens: 50,
    });
  });
});
