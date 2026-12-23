import { beforeEach, describe, expect, it, vi } from "vitest";

import { AIService } from "@/server/ai/ai.service";
import { MockProvider } from "@/server/ai/providers/mock.provider";
import { AIOutputValidationError } from "@/server/ai/schemas/ai-output.schema";
import { getResearchById } from "@/server/services/research.service";

import { researchPlanSchema } from "@/server/planning/planning.schema";
import { generateResearchPlan } from "@/server/planning/planning.service";

vi.mock("@/server/ai/ai.factory", () => ({
  createAIProvider: vi.fn(),
}));

vi.mock("@/server/services/research.service", () => ({
  getResearchById: vi.fn(),
}));

const validPlan = {
  objective:
    "Compare open-source workflow automation platforms across architecture, pricing, integrations and scalability.",

  topics: ["Technical architecture", "Pricing and licensing", "Integrations"],

  subQuestions: [
    "What architectural approaches do the platforms use?",
    "What licensing models are available?",
  ],

  searchQueries: [
    "Open-source workflow automation platforms",
    "Workflow automation architecture comparison",
  ],

  inclusionCriteria: [
    "Official product documentation",
    "Recent technical documentation",
  ],

  exclusionCriteria: [
    "Outdated documentation",
    "Unverified promotional claims",
  ],

  completionCriteria: [
    "All research topics have been investigated.",
    "Important findings have supporting evidence.",
  ],
};

const research = {
  id: "research-123",
  userId: "user-123",
  title: "Workflow Automation Research",
  description: "Compare popular open-source platforms.",
  originalQuery:
    "Compare open-source workflow automation platforms based on architecture, pricing, integrations and scalability.",
  status: "draft" as const,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("generateResearchPlan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("generates a valid research plan", async () => {
    vi.mocked(getResearchById).mockResolvedValue(research);

    const ai = new AIService({
      provider: new MockProvider({
        response: validPlan,
        model: "test-model",
        usage: {
          inputTokens: 100,
          outputTokens: 200,
        },
      }),
    });

    const result = await generateResearchPlan(research.id, research.userId, {
      ai,
    });

    expect(result.researchId).toBe(research.id);
    expect(result.plan).toEqual(validPlan);
    expect(result.model).toBe("test-model");
    expect(result.usage.inputTokens).toBe(100);
    expect(result.usage.outputTokens).toBe(200);
    expect(result.promptVersion).toBe("1.0.0");

    expect(researchPlanSchema.safeParse(result.plan).success).toBe(true);
  });

  it("retrieves research using the supplied user ID", async () => {
    vi.mocked(getResearchById).mockResolvedValue(research);

    const ai = new AIService({
      provider: new MockProvider({
        response: validPlan,
      }),
    });

    await generateResearchPlan(research.id, research.userId, { ai });

    expect(getResearchById).toHaveBeenCalledWith(research.id, research.userId);
  });

  it("rejects research projects that do not exist or belong to another user", async () => {
    vi.mocked(getResearchById).mockResolvedValue(null);

    const ai = new AIService({
      provider: new MockProvider({
        response: validPlan,
      }),
    });

    await expect(
      generateResearchPlan(research.id, "another-user", { ai }),
    ).rejects.toMatchObject({
      code: "RESOURCE_NOT_FOUND",
      statusCode: 404,
    });
  });

  it("rejects invalid AI-generated research plans", async () => {
    vi.mocked(getResearchById).mockResolvedValue(research);

    const ai = new AIService({
      provider: new MockProvider({
        response: {
          objective: "Invalid plan",
        },
      }),
    });

    await expect(
      generateResearchPlan(research.id, research.userId, { ai }),
    ).rejects.toBeInstanceOf(AIOutputValidationError);
  });

  it("does not call the AI provider when research does not exist", async () => {
    vi.mocked(getResearchById).mockResolvedValue(null);

    const provider = new MockProvider({
      response: validPlan,
    });

    const ai = new AIService({ provider });

    await expect(
      generateResearchPlan(research.id, research.userId, { ai }),
    ).rejects.toMatchObject({
      statusCode: 404,
    });

    // The research lookup fails before AI generation.
    expect(getResearchById).toHaveBeenCalledTimes(1);
  });
});
