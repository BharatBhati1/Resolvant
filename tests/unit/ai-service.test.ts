import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";

import type { LLMProvider } from "@/server/ai/provider.interface";
import type { LLMRequest, LLMResponse } from "@/server/ai/types";

const { generateMock, getLLMProviderMock } = vi.hoisted(() => ({
  generateMock: vi.fn(),
  getLLMProviderMock: vi.fn(),
}));

vi.mock("@/server/ai/provider.factory", () => ({
  getLLMProvider: getLLMProviderMock,
}));

import { generateObject } from "@/server/ai/services/ai.service";

const researchPlanSchema = z.object({
  objective: z.string(),
  topics: z.array(z.string()),
  subQuestions: z.array(z.string()),
  searchQueries: z.array(z.string()),
  inclusionCriteria: z.array(z.string()),
  exclusionCriteria: z.array(z.string()),
  completionCriteria: z.array(z.string()),
});

type ResearchPlan = z.infer<typeof researchPlanSchema>;

const validResearchPlan: ResearchPlan = {
  objective: "Compare workflow automation platforms.",
  topics: ["Architecture", "Pricing", "Integrations"],
  subQuestions: [
    "What architectures do the platforms use?",
    "How do their pricing models compare?",
  ],
  searchQueries: [
    "Open-source workflow automation platforms",
    "Workflow automation pricing comparison",
  ],
  inclusionCriteria: ["Official documentation", "Recent technical articles"],
  exclusionCriteria: ["Unverified claims", "Outdated sources"],
  completionCriteria: ["All research topics have sufficient evidence."],
};

const mockResponse: LLMResponse = {
  text: JSON.stringify(validResearchPlan),
  model: "mock-model",
  provider: "mock",
  usage: {
    inputTokens: 100,
    outputTokens: 200,
    totalTokens: 300,
  },
  finishReason: "stop",
  durationMs: 150,
};

function createMockProvider(): LLMProvider {
  return {
    name: "mock",
    generate: generateMock,
  };
}

function createParams() {
  return {
    systemPrompt: "Generate a structured research plan.",
    userPrompt: "Compare workflow automation platforms.",
    schema: researchPlanSchema,
  };
}

describe("AI Service - generateObject", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    generateMock.mockResolvedValue(mockResponse);
    getLLMProviderMock.mockReturnValue(createMockProvider());
  });

  it("generates and validates a structured response", async () => {
    const result = await generateObject(createParams());

    expect(result.data).toEqual(validResearchPlan);
    expect(result.model).toBe("mock-model");
    expect(result.provider).toBe("mock");

    expect(generateMock).toHaveBeenCalledOnce();
  });

  it("sends system and user prompts to the provider", async () => {
    await generateObject(createParams());

    const request = generateMock.mock.calls[0]?.[0] as LLMRequest;

    expect(request.messages).toHaveLength(2);
    expect(request.messages[0]?.role).toBe("system");
    expect(request.messages[1]?.role).toBe("user");

    expect(request.messages[0]?.content).toContain(
      "Generate a structured research plan.",
    );

    expect(request.messages[1]?.content).toBe(
      "Compare workflow automation platforms.",
    );
  });

  it("rejects invalid JSON responses", async () => {
    generateMock.mockResolvedValue({
      ...mockResponse,
      text: "{ invalid json",
    });

    await expect(generateObject(createParams())).rejects.toMatchObject({
      code: ERROR_CODES.AI_INVALID_RESPONSE,
    });
  });

  it("rejects responses that do not match the schema", async () => {
    generateMock.mockResolvedValue({
      ...mockResponse,
      text: JSON.stringify({
        objective: "Compare platforms.",
        topics: "Architecture",
      }),
    });

    await expect(generateObject(createParams())).rejects.toMatchObject({
      code: ERROR_CODES.AI_INVALID_RESPONSE,
    });
  });

  it("preserves provider errors", async () => {
    const providerError = new AppError({
      code: ERROR_CODES.AI_RATE_LIMIT_EXCEEDED,
      statusCode: 429,
      message: "AI rate limit exceeded.",
    });

    generateMock.mockRejectedValue(providerError);

    await expect(generateObject(createParams())).rejects.toBe(providerError);
  });

  it("preserves usage metadata", async () => {
    const result = await generateObject(createParams());

    expect(result.usage).toEqual({
      inputTokens: 100,
      outputTokens: 200,
      totalTokens: 300,
    });
  });

  it("passes cancellation signals to the provider", async () => {
    const controller = new AbortController();

    await generateObject({
      ...createParams(),
      signal: controller.signal,
    });

    const request = generateMock.mock.calls[0]?.[0] as LLMRequest;

    expect(request.signal).toBe(controller.signal);
  });

  it("rejects empty system prompts", async () => {
    await expect(
      generateObject({
        ...createParams(),
        systemPrompt: "   ",
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.VALIDATION_ERROR,
    });

    expect(generateMock).not.toHaveBeenCalled();
  });

  it("rejects empty user prompts", async () => {
    await expect(
      generateObject({
        ...createParams(),
        userPrompt: "",
      }),
    ).rejects.toMatchObject({
      code: ERROR_CODES.VALIDATION_ERROR,
    });

    expect(generateMock).not.toHaveBeenCalled();
  });
});
