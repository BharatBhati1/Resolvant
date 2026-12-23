import { beforeEach, describe, expect, it, vi } from "vitest";

import { auth } from "@/lib/auth/auth";
import {
  generateResearchPlan,
  getResearchPlan,
  updateResearchPlan,
} from "@/server/planning/planning.service";

import { POST, GET, PATCH } from "@/app/api/research/[researchId]/plan/route";
import { AppError } from "@/server/errors";
import { ERROR_CODES } from "@/lib/errors/error-codes";

vi.mock("@/lib/auth/auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

vi.mock("next/headers", () => ({
  headers: vi.fn().mockResolvedValue(new Headers()),
}));

vi.mock("@/server/planning/planning.service", () => ({
  generateResearchPlan: vi.fn(),
  getResearchPlan: vi.fn(),
  updateResearchPlan: vi.fn(),
}));

const researchId = "123e4567-e89b-42d3-a456-426614174000";

const session = {
  user: {
    id: "user-123",
  },
};

const validPlan = {
  objective:
    "Compare open-source workflow automation platforms across architecture, pricing, integrations and scalability.",
  topics: ["Technical architecture"],
  subQuestions: ["What architectural approaches do the platforms use?"],
  searchQueries: ["Open-source workflow automation platforms"],
  inclusionCriteria: ["Official product documentation"],
  exclusionCriteria: ["Outdated documentation"],
  completionCriteria: ["All research topics have been investigated."],
};

const savedPlan = {
  id: "plan-123",
  researchProjectId: researchId,
  generatedPlan: validPlan,
  planData: validPlan,
  status: "draft" as const,
  model: "test-model",
  promptVersion: "1.0.0",
  approvedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

function createContext(id = researchId) {
  return {
    params: Promise.resolve({
      researchId: id,
    }),
  };
}

function createRequest(body?: unknown): Request {
  return new Request("http://localhost/api/research/test/plan", {
    method: body === undefined ? "GET" : "POST",
    ...(body === undefined
      ? {}
      : {
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }),
  });
}

async function getResponseBody(response: Response) {
  return response.json();
}

describe("Research Plan API", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(auth.api.getSession).mockResolvedValue(
      session as Awaited<ReturnType<typeof auth.api.getSession>>,
    );
  });

  describe("POST /api/research/[researchId]/plan", () => {
    it("generates a research plan successfully", async () => {
      vi.mocked(generateResearchPlan).mockResolvedValue({
        researchId,
        plan: savedPlan,
        usage: {
          inputTokens: 100,
          outputTokens: 200,
        },
      });

      const response = await POST(createRequest(), createContext());

      const body = await getResponseBody(response);

      expect(response.status).toBe(201);
      expect(body.success).toBe(true);
      expect(body.data.researchId).toBe(researchId);

      expect(generateResearchPlan).toHaveBeenCalledWith(
        researchId,
        session.user.id,
      );
    });

    it("rejects unauthenticated requests", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null);

      const response = await POST(createRequest(), createContext());

      expect(response.status).toBe(401);
      expect(generateResearchPlan).not.toHaveBeenCalled();
    });

    it("rejects invalid research IDs", async () => {
      const response = await POST(createRequest(), createContext("invalid-id"));

      expect(response.status).toBe(400);
      expect(generateResearchPlan).not.toHaveBeenCalled();
    });

    it("returns conflict when a plan already exists", async () => {
      vi.mocked(generateResearchPlan).mockRejectedValue(
        new AppError({
          code: ERROR_CODES.CONFLICT,
          message: "Plan already exists.",
          statusCode: 409,
        }),
      );

      const response = await POST(createRequest(), createContext());

      expect(response.status).toBe(409);
    });
  });

  describe("GET /api/research/[researchId]/plan", () => {
    it("retrieves an existing research plan", async () => {
      vi.mocked(getResearchPlan).mockResolvedValue(savedPlan);

      const response = await GET(createRequest(), createContext());

      const body = await getResponseBody(response);

      expect(response.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.id).toBe("plan-123");
      expect(body.data.researchProjectId).toBe(researchId);
      expect(body.data.status).toBe("draft");
      expect(body.data.model).toBe("test-model");
      expect(body.data.promptVersion).toBe("1.0.0");
      expect(body.data.generatedPlan).toEqual(validPlan);
      expect(body.data.planData).toEqual(validPlan);
      expect(body.data.createdAt).toBe(savedPlan.createdAt.toISOString());
      expect(body.data.updatedAt).toBe(savedPlan.updatedAt.toISOString());

      expect(getResearchPlan).toHaveBeenCalledWith(researchId, session.user.id);
    });

    it("rejects unauthenticated requests", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null);

      const response = await GET(createRequest(), createContext());

      expect(response.status).toBe(401);
      expect(getResearchPlan).not.toHaveBeenCalled();
    });

    it("returns not found when the plan does not exist", async () => {
      vi.mocked(getResearchPlan).mockRejectedValue(
        new AppError({
          code: ERROR_CODES.RESOURCE_NOT_FOUND,
          message: "Research plan not found.",
          statusCode: 404,
        }),
      );

      const response = await GET(createRequest(), createContext());

      expect(response.status).toBe(404);
    });
  });

  describe("PATCH /api/research/[researchId]/plan", () => {
    it("updates an existing research plan", async () => {
      vi.mocked(updateResearchPlan).mockResolvedValue({
        ...savedPlan,
        planData: validPlan,
      });

      const response = await PATCH(createRequest(validPlan), createContext());

      const body = await getResponseBody(response);

      expect(response.status).toBe(200);
      expect(body.success).toBe(true);

      expect(updateResearchPlan).toHaveBeenCalledWith(
        researchId,
        session.user.id,
        validPlan,
      );
    });

    it("rejects invalid plan data", async () => {
      const response = await PATCH(
        createRequest({
          objective: "Invalid",
        }),
        createContext(),
      );

      expect(response.status).toBe(400);
      expect(updateResearchPlan).not.toHaveBeenCalled();
    });

    it("rejects unauthenticated requests", async () => {
      vi.mocked(auth.api.getSession).mockResolvedValue(null);

      const response = await PATCH(createRequest(validPlan), createContext());

      expect(response.status).toBe(401);
      expect(updateResearchPlan).not.toHaveBeenCalled();
    });

    it("returns conflict when the plan cannot be updated", async () => {
      vi.mocked(updateResearchPlan).mockRejectedValue(
        new AppError({
          code: ERROR_CODES.CONFLICT,
          message: "Plan already approved.",
          statusCode: 409,
        }),
      );

      const response = await PATCH(createRequest(validPlan), createContext());

      expect(response.status).toBe(409);
    });
  });
});
