// tests/unit/planning/planning.service.test.ts

import { describe, it, expect, vi, beforeEach } from "vitest";

import type { ResearchPlan } from "@/server/planning/planning.schema";

vi.mock("@/server/ai/ai.service", () => ({
  AIService: class {
    generateObject = vi.fn();
  },
  aiService: {
    generateObject: vi.fn(),
  },
}));

import { AIService } from "@/server/ai/ai.service";
import { PlanningService } from "@/server/planning/planning.service";

const validPlan: ResearchPlan = {
  title: "AI in Healthcare Research",
  objective:
    "Investigate how artificial intelligence is transforming healthcare.",
  methodology:
    "Analyze published research, industry reports, and documented case studies.",
  subtasks: [
    {
      title: "Analyze current applications",
      description: "Identify major applications of AI in modern healthcare.",
      searchQuery: "AI applications in healthcare",
      expectedOutcome: "A summary of major healthcare AI applications.",
      priority: "high",
    },
    {
      title: "Evaluate challenges",
      description: "Investigate technical, ethical, and regulatory challenges.",
      searchQuery: "AI healthcare ethical challenges",
      expectedOutcome: "An overview of major implementation challenges.",
      priority: "medium",
    },
  ],
  expectedDeliverables: ["A comprehensive research report"],
  estimatedComplexity: "medium",
};

const input = {
  title: "AI in Healthcare",
  description: "Focus on clinical applications",
  originalQuery: "How is AI transforming healthcare diagnostics?",
};

function createMockAI(): AIService {
  const ai = new AIService() as AIService;
  ai.generateObject = vi.fn().mockResolvedValue({
    output: validPlan,
    model: "gemini-2.0-flash",
    usage: { inputTokens: 100, outputTokens: 200 },
  });
  return ai;
}

describe("PlanningService", () => {
  let service: PlanningService;
  let mockAI: AIService;

  beforeEach(() => {
    mockAI = createMockAI();
    service = new PlanningService({ ai: mockAI });
  });

  it("returns plan, model, and usage on success", async () => {
    const result = await service.generateResearchPlan(input);

    expect(result.plan).toEqual(validPlan);
    expect(result.model).toBe("gemini-2.0-flash");
    expect(result.usage).toEqual({ inputTokens: 100, outputTokens: 200 });
  });

  it("passes correct prompts and schema to ai", async () => {
    await service.generateResearchPlan(input);

    expect(mockAI.generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        systemPrompt: expect.stringContaining(
          "expert research planning assistant",
        ),
        userPrompt: expect.stringContaining("AI in Healthcare"),
        schema: expect.anything(),
      }),
    );
  });

  it("handles null description gracefully", async () => {
    await service.generateResearchPlan({ ...input, description: null });

    expect(mockAI.generateObject).toHaveBeenCalledWith(
      expect.objectContaining({
        userPrompt: expect.stringContaining("No additional context provided."),
      }),
    );
  });

  it("propagates errors from ai", async () => {
    mockAI.generateObject = vi
      .fn()
      .mockRejectedValue(new Error("Provider unavailable"));

    await expect(service.generateResearchPlan(input)).rejects.toThrow(
      "Provider unavailable",
    );
  });

  it("uses the injected AI instance, not the default", async () => {
    await service.generateResearchPlan(input);

    expect(mockAI.generateObject).toHaveBeenCalledTimes(1);
  });
});
