import { beforeEach, describe, expect, it, vi } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors";

const { getSession, transitionResearchStatus } = vi.hoisted(() => ({
  getSession: vi.fn(),
  transitionResearchStatus: vi.fn(),
}));

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
}));

vi.mock("@/lib/auth/auth", () => ({
  auth: {
    api: {
      getSession,
    },
  },
}));

vi.mock("@/server/services/research.service", () => ({
  transitionResearchStatus,
}));

import { PATCH } from "@/app/api/research/[researchId]/status/route";

const validResearchId = "550e8400-e29b-41d4-a716-446655440000";

const context = {
  params: Promise.resolve({
    researchId: validResearchId,
  }),
};

function createRequest(body: string) {
  return new Request(
    `http://localhost/api/research/${validResearchId}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body,
    },
  );
}

describe("PATCH /api/research/[researchId]/status", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    getSession.mockResolvedValue({
      user: {
        id: "user-1",
      },
    });

    transitionResearchStatus.mockResolvedValue({
      id: validResearchId,
      userId: "user-1",
      status: "queued",
    });
  });

  it("should reject unauthenticated requests", async () => {
    getSession.mockResolvedValue(null);

    const response = await PATCH(
      createRequest(JSON.stringify({ status: "queued" })),
      context,
    );

    expect(response.status).toBe(401);
    expect(transitionResearchStatus).not.toHaveBeenCalled();
  });

  it("should reject invalid research IDs", async () => {
    const response = await PATCH(
      createRequest(JSON.stringify({ status: "queued" })),
      {
        params: Promise.resolve({
          researchId: "invalid-id",
        }),
      },
    );

    expect(response.status).toBe(400);
    expect(transitionResearchStatus).not.toHaveBeenCalled();
  });

  it("should reject invalid JSON", async () => {
    const response = await PATCH(createRequest("{invalid-json"), context);

    expect(response.status).toBe(400);
    expect(transitionResearchStatus).not.toHaveBeenCalled();
  });

  it("should reject invalid status values", async () => {
    const response = await PATCH(
      createRequest(JSON.stringify({ status: "unknown" })),
      context,
    );

    expect(response.status).toBe(400);
    expect(transitionResearchStatus).not.toHaveBeenCalled();
  });

  it("should successfully transition research status", async () => {
    const response = await PATCH(
      createRequest(JSON.stringify({ status: "queued" })),
      context,
    );

    expect(response.status).toBe(200);

    expect(transitionResearchStatus).toHaveBeenCalledWith(
      validResearchId,
      "user-1",
      "queued",
    );

    await expect(response.json()).resolves.toMatchObject({
      success: true,
      data: {
        id: validResearchId,
        status: "queued",
      },
    });
  });

  it("should return 404 when research does not exist or is inaccessible", async () => {
    transitionResearchStatus.mockRejectedValue(
      new AppError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: "Research project not found.",
        statusCode: 404,
      }),
    );

    const response = await PATCH(
      createRequest(JSON.stringify({ status: "queued" })),
      context,
    );

    expect(response.status).toBe(404);
  });

  it("should return 409 for invalid lifecycle transitions", async () => {
    transitionResearchStatus.mockRejectedValue(
      new AppError({
        code: ERROR_CODES.CONFLICT,
        message: "Cannot transition research from draft to completed.",
        statusCode: 409,
      }),
    );

    const response = await PATCH(
      createRequest(JSON.stringify({ status: "completed" })),
      context,
    );

    expect(response.status).toBe(409);
  });
});
