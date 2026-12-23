import { beforeEach, describe, expect, it, vi } from "vitest";

import { AIService } from "@/server/ai/ai.service";
import { MockProvider } from "@/server/ai/providers/mock.provider";
import { AIOutputValidationError } from "@/server/ai/schemas/ai-output.schema";
import { getResearchById } from "@/server/services/research.service";

import { researchPlanSchema } from "@/server/planning/planning.schema";
// import { generateResearchPlan } from "@/server/planning/planning.service";
import {
  generateResearchPlan,
  getResearchPlan,
  updateResearchPlan,
  approveResearchPlan,
} from "@/server/planning/planning.service";
import type { CreateResearchPlanRecord } from "@/server/planning/planning.repository";
import type { researchPlans } from "@/db/schema/research-plans";
import type { ResearchPlan } from "@/server/planning/planning.schema";

vi.mock("@/server/ai/ai.factory", () => ({
  createAIProvider: vi.fn(),
}));

vi.mock("@/server/services/research.service", () => ({
  getResearchById: vi.fn(),
}));

vi.mock("@/db", () => ({
  db: {},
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

type ResearchPlanRecord = typeof researchPlans.$inferSelect;

function createRepositoryMock() {
  const createResearchPlan =
    vi.fn<
      (input: CreateResearchPlanRecord) => Promise<ResearchPlanRecord | null>
    >();

  createResearchPlan.mockImplementation(async (input) => ({
    id: "plan-123",
    researchProjectId: input.researchId,
    generatedPlan: input.generatedPlan,
    planData: input.planData,
    status: "draft" as const,
    model: input.model,
    promptVersion: input.promptVersion,
    approvedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  const getResearchPlanByResearchId =
    vi.fn<
      (researchId: string, userId: string) => Promise<ResearchPlanRecord | null>
    >();

  getResearchPlanByResearchId.mockImplementation(async () => ({
    id: "plan-123",
    researchProjectId: "research-123",
    generatedPlan: validPlan,
    planData: validPlan,
    status: "draft" as const,
    model: "test-model",
    promptVersion: "1.0.0",
    approvedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  const updateResearchPlan =
    vi.fn<
      (
        researchId: string,
        userId: string,
        planData: ResearchPlan,
      ) => Promise<ResearchPlanRecord | null>
    >();

  updateResearchPlan.mockImplementation(
    async (_researchId, _userId, planData) => ({
      id: "plan-123",
      researchProjectId: "research-123",
      generatedPlan: validPlan,
      planData,
      status: "draft" as const,
      model: "test-model",
      promptVersion: "1.0.0",
      approvedAt: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    }),
  );

  const approveResearchPlan =
    vi.fn<
      (researchId: string, userId: string) => Promise<ResearchPlanRecord | null>
    >();

  approveResearchPlan.mockImplementation(async () => ({
    id: "plan-123",
    researchProjectId: "research-123",
    generatedPlan: validPlan,
    planData: validPlan,
    status: "approved" as const,
    model: "test-model",
    promptVersion: "1.0.0",
    approvedAt: new Date(),
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  return {
    createResearchPlan,
    getResearchPlanByResearchId,
    updateResearchPlan,
    approveResearchPlan,
  };
}

describe("generateResearchPlan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("generates and persists a valid research plan", async () => {
    vi.mocked(getResearchById).mockResolvedValue(research);

    const repository = createRepositoryMock();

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
      repository,
    });

    expect(result.researchId).toBe(research.id);
    expect(result.plan.id).toBe("plan-123");
    expect(result.plan.generatedPlan).toEqual(validPlan);
    expect(result.plan.planData).toEqual(validPlan);
    expect(result.plan.status).toBe("draft");
    expect(result.usage.inputTokens).toBe(100);
    expect(result.usage.outputTokens).toBe(200);

    expect(repository.createResearchPlan).toHaveBeenCalledWith({
      researchId: research.id,
      generatedPlan: validPlan,
      planData: validPlan,
      model: "test-model",
      promptVersion: "1.0.0",
    });

    expect(researchPlanSchema.safeParse(result.plan.planData).success).toBe(
      true,
    );
  });

  it("retrieves research using the supplied user ID", async () => {
    vi.mocked(getResearchById).mockResolvedValue(research);

    const repository = createRepositoryMock();

    const ai = new AIService({
      provider: new MockProvider({
        response: validPlan,
      }),
    });

    await generateResearchPlan(research.id, research.userId, {
      ai,
      repository,
    });

    expect(getResearchById).toHaveBeenCalledWith(research.id, research.userId);
  });

  it("rejects research projects that do not exist or belong to another user", async () => {
    vi.mocked(getResearchById).mockResolvedValue(null);

    const repository = createRepositoryMock();

    const ai = new AIService({
      provider: new MockProvider({
        response: validPlan,
      }),
    });

    await expect(
      generateResearchPlan(research.id, "another-user", {
        ai,
        repository,
      }),
    ).rejects.toMatchObject({
      code: "RESOURCE_NOT_FOUND",
      statusCode: 404,
    });

    expect(repository.createResearchPlan).not.toHaveBeenCalled();
  });

  it("rejects invalid AI-generated research plans", async () => {
    vi.mocked(getResearchById).mockResolvedValue(research);

    const repository = createRepositoryMock();

    const ai = new AIService({
      provider: new MockProvider({
        response: {
          objective: "Invalid plan",
        },
      }),
    });

    await expect(
      generateResearchPlan(research.id, research.userId, {
        ai,
        repository,
      }),
    ).rejects.toBeInstanceOf(AIOutputValidationError);

    expect(repository.createResearchPlan).not.toHaveBeenCalled();
  });

  it("does not call AI when research does not exist", async () => {
    vi.mocked(getResearchById).mockResolvedValue(null);

    const repository = createRepositoryMock();

    const ai = new AIService({
      provider: new MockProvider({
        response: validPlan,
      }),
    });

    await expect(
      generateResearchPlan(research.id, research.userId, {
        ai,
        repository,
      }),
    ).rejects.toMatchObject({
      statusCode: 404,
    });

    expect(repository.createResearchPlan).not.toHaveBeenCalled();
  });

  it("rejects duplicate plan creation", async () => {
    vi.mocked(getResearchById).mockResolvedValue(research);

    const repository = createRepositoryMock();
    repository.createResearchPlan.mockResolvedValue(null);

    const ai = new AIService({
      provider: new MockProvider({
        response: validPlan,
      }),
    });

    await expect(
      generateResearchPlan(research.id, research.userId, {
        ai,
        repository,
      }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      statusCode: 409,
    });
  });

  describe("getResearchPlan", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("returns a saved plan", async () => {
      vi.mocked(getResearchById).mockResolvedValue(research);

      const repository = createRepositoryMock();

      const plan = await getResearchPlan(research.id, research.userId, {
        repository,
      });

      expect(plan.id).toBe("plan-123");
      expect(plan.researchProjectId).toBe("research-123");
      expect(plan.status).toBe("draft");
      expect(repository.getResearchPlanByResearchId).toHaveBeenCalledWith(
        research.id,
        research.userId,
      );
    });

    it("returns 404 when the research project does not exist", async () => {
      vi.mocked(getResearchById).mockResolvedValue(null);

      const repository = createRepositoryMock();

      await expect(
        getResearchPlan(research.id, research.userId, { repository }),
      ).rejects.toMatchObject({
        code: "RESOURCE_NOT_FOUND",
        statusCode: 404,
      });

      expect(repository.getResearchPlanByResearchId).not.toHaveBeenCalled();
    });

    it("returns 404 when no plan exists for the research project", async () => {
      vi.mocked(getResearchById).mockResolvedValue(research);

      const repository = createRepositoryMock();
      repository.getResearchPlanByResearchId.mockResolvedValue(null);

      await expect(
        getResearchPlan(research.id, research.userId, { repository }),
      ).rejects.toMatchObject({
        code: "RESOURCE_NOT_FOUND",
        statusCode: 404,
      });
    });
  });

  describe("updateResearchPlan", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("updates a draft plan successfully", async () => {
      vi.mocked(getResearchById).mockResolvedValue(research);

      const repository = createRepositoryMock();

      const updatedPlan = {
        ...validPlan,
        objective: "Updated objective",
      };

      const result = await updateResearchPlan(
        research.id,
        research.userId,
        updatedPlan,
        { repository },
      );

      expect(result.id).toBe("plan-123");
      expect(result.planData).toEqual(updatedPlan);
      expect(repository.updateResearchPlan).toHaveBeenCalledWith(
        research.id,
        research.userId,
        updatedPlan,
      );
    });

    it("rejects updates to approved plans with 409", async () => {
      vi.mocked(getResearchById).mockResolvedValue(research);

      const repository = createRepositoryMock();
      repository.updateResearchPlan.mockResolvedValue(null);

      await expect(
        updateResearchPlan(research.id, research.userId, validPlan, {
          repository,
        }),
      ).rejects.toMatchObject({
        code: "CONFLICT",
        statusCode: 409,
      });
    });

    it("returns 404 when the research project does not exist", async () => {
      vi.mocked(getResearchById).mockResolvedValue(null);

      const repository = createRepositoryMock();

      await expect(
        updateResearchPlan(research.id, research.userId, validPlan, {
          repository,
        }),
      ).rejects.toMatchObject({
        code: "RESOURCE_NOT_FOUND",
        statusCode: 404,
      });

      expect(repository.updateResearchPlan).not.toHaveBeenCalled();
    });

    it("returns 404 when no plan exists", async () => {
      vi.mocked(getResearchById).mockResolvedValue(research);
      const repository = createRepositoryMock();
      repository.getResearchPlanByResearchId.mockResolvedValue(null);

      await expect(
        updateResearchPlan(research.id, research.userId, validPlan, {
          repository,
        }),
      ).rejects.toMatchObject({
        code: "RESOURCE_NOT_FOUND",
        statusCode: 404,
      });

      expect(repository.updateResearchPlan).not.toHaveBeenCalled();
    });
  });

  describe("approveResearchPlan", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("approves a draft plan successfully", async () => {
      vi.mocked(getResearchById).mockResolvedValue(research);

      const repository = createRepositoryMock();

      const result = await approveResearchPlan(research.id, research.userId, {
        repository,
      });

      expect(result.id).toBe("plan-123");
      expect(result.status).toBe("approved");
      expect(result.approvedAt).toBeInstanceOf(Date);
      expect(repository.approveResearchPlan).toHaveBeenCalledWith(
        research.id,
        research.userId,
      );
    });

    it("rejects duplicate approval with 409", async () => {
      vi.mocked(getResearchById).mockResolvedValue(research);

      const repository = createRepositoryMock();
      repository.approveResearchPlan.mockResolvedValue(null);

      await expect(
        approveResearchPlan(research.id, research.userId, { repository }),
      ).rejects.toMatchObject({
        code: "CONFLICT",
        statusCode: 409,
      });
    });

    it("returns 404 when the research project does not exist", async () => {
      vi.mocked(getResearchById).mockResolvedValue(null);

      const repository = createRepositoryMock();

      await expect(
        approveResearchPlan(research.id, research.userId, { repository }),
      ).rejects.toMatchObject({
        code: "RESOURCE_NOT_FOUND",
        statusCode: 404,
      });

      expect(repository.approveResearchPlan).not.toHaveBeenCalled();
    });

    it("returns 404 when no plan exists", async () => {
      vi.mocked(getResearchById).mockResolvedValue(research);
      const repository = createRepositoryMock();
      repository.getResearchPlanByResearchId.mockResolvedValue(null);

      await expect(
        approveResearchPlan(research.id, research.userId, { repository }),
      ).rejects.toMatchObject({
        code: "RESOURCE_NOT_FOUND",
        statusCode: 404,
      });

      expect(repository.approveResearchPlan).not.toHaveBeenCalled();
    });
  });
});
