import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/research/[researchId]/execute/route";

vi.mock("next/headers", () => ({
  headers: vi.fn(),
}));

vi.mock("@/lib/auth/auth", () => ({
  auth: {
    api: {
      getSession: vi.fn(),
    },
  },
}));

vi.mock("@/server/services/research.service", () => ({
  getResearchById: vi.fn(),
}));

vi.mock("@/server/search/search.service", () => ({
  searchResearch: vi.fn(),
}));

vi.mock("@/server/sources/source.service", () => ({
  processDiscoveredSources: vi.fn(),
}));

import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { getResearchById } from "@/server/services/research.service";
import { searchResearch } from "@/server/search/search.service";
import { processDiscoveredSources } from "@/server/sources/source.service";
import { AppError } from "@/server/errors";
import { ERROR_CODES } from "@/lib/errors/error-codes";

const mockHeaders = vi.mocked(headers);
const mockGetSession = vi.mocked(auth.api.getSession);
const mockGetResearch = vi.mocked(getResearchById);
const mockSearchResearch = vi.mocked(searchResearch);
const mockProcessSources = vi.mocked(processDiscoveredSources);

const RESEARCH_ID = randomUUID();
const USER_ID = randomUUID();

function createContext(researchId: string = RESEARCH_ID) {
  return {
    params: Promise.resolve({ researchId }),
  };
}

describe("POST /api/research/[researchId]/execute", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(new Headers() as any);
  });

  it("returns 401 when not authenticated", async () => {
    mockGetSession.mockResolvedValue(null);

    const response = await POST(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 400 for invalid research ID", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);

    const response = await POST(
      new Request("http://localhost"),
      createContext("not-a-uuid"),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 404 when research project does not exist", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);
    mockGetResearch.mockResolvedValue(null);

    const response = await POST(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("RESOURCE_NOT_FOUND");
  });

  it("returns 409 when plan is not approved", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);
    mockGetResearch.mockResolvedValue({ id: RESEARCH_ID } as any);
    mockSearchResearch.mockRejectedValue(
      new AppError({
        code: ERROR_CODES.CONFLICT,
        message: "Research plan must be approved before searching.",
        statusCode: 409,
      }),
    );

    const response = await POST(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error.code).toBe("CONFLICT");
  });

  it("returns 200 with search and extraction results on success", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);
    mockGetResearch.mockResolvedValue({ id: RESEARCH_ID } as any);

    const mockSearchResult = {
      researchId: RESEARCH_ID,
      totalQueries: 3,
      completedQueries: 3,
      totalResults: 15,
      uniqueSources: 12,
      savedSources: 12,
      results: [],
    };

    const mockExtractionResult = {
      researchProjectId: RESEARCH_ID,
      totalSources: 12,
      extractedSources: 10,
      failedSources: 2,
      results: [],
    };

    mockSearchResearch.mockResolvedValue(mockSearchResult);
    mockProcessSources.mockResolvedValue(mockExtractionResult);

    const response = await POST(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.researchId).toBe(RESEARCH_ID);
    expect(body.data.search).toEqual(mockSearchResult);
    expect(body.data.extraction).toEqual(mockExtractionResult);

    expect(mockSearchResearch).toHaveBeenCalledWith(RESEARCH_ID, USER_ID);
    expect(mockProcessSources).toHaveBeenCalledWith(RESEARCH_ID);
  });
});
