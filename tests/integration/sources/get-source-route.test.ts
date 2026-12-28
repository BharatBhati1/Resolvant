import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { GET } from "@/app/api/sources/[sourceId]/route";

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

vi.mock("@/server/sources/source.repository", () => ({
  sourceRepository: {
    getSourceById: vi.fn(),
  },
}));

import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { getResearchById } from "@/server/services/research.service";
import { sourceRepository } from "@/server/sources/source.repository";

const mockHeaders = vi.mocked(headers);
const mockGetSession = vi.mocked(auth.api.getSession);
const mockGetResearch = vi.mocked(getResearchById);
const mockGetSourceById = vi.mocked(sourceRepository.getSourceById);

const RESEARCH_ID = randomUUID();
const SOURCE_ID = randomUUID();
const USER_ID = randomUUID();

function createSource(overrides = {}) {
  return {
    id: SOURCE_ID,
    researchProjectId: RESEARCH_ID,
    url: "https://example.com/article",
    canonicalUrl: "https://example.com/article",
    title: "Example Article",
    domain: "example.com",
    snippet: "A snippet",
    publishedAt: null,
    extractedContent: "Full extracted content here.",
    contentHash: "abc123",
    fetchedAt: new Date(),
    extractionVersion: "1.0.0",
    errorMessage: null,
    status: "extracted" as const,
    createdAt: new Date(),
    ...overrides,
  };
}

function createContext(sourceId: string = SOURCE_ID) {
  return {
    params: Promise.resolve({ sourceId }),
  };
}

describe("GET /api/sources/[sourceId]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHeaders.mockResolvedValue(new Headers() as any);
  });

  it("returns 401 when not authenticated", async () => {
    mockGetSession.mockResolvedValue(null);

    const response = await GET(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("returns 400 for invalid source ID", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);

    const response = await GET(
      new Request("http://localhost"),
      createContext("not-a-uuid"),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 404 when source does not exist", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);
    mockGetSourceById.mockResolvedValue(null);

    const response = await GET(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("RESOURCE_NOT_FOUND");
  });

  it("returns 404 when user does not own the research project", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);
    mockGetSourceById.mockResolvedValue(createSource() as any);
    mockGetResearch.mockResolvedValue(null);

    const response = await GET(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("RESOURCE_NOT_FOUND");
  });

  it("returns full source record including extracted content", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);
    const source = createSource({
      extractedContent: "This is the full extracted content.",
    });
    mockGetSourceById.mockResolvedValue(source as any);
    mockGetResearch.mockResolvedValue({ id: RESEARCH_ID } as any);

    const response = await GET(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.id).toBe(SOURCE_ID);
    expect(body.data.extractedContent).toBe(
      "This is the full extracted content.",
    );
    expect(body.data.status).toBe("extracted");

    expect(mockGetResearch).toHaveBeenCalledWith(RESEARCH_ID, USER_ID);
  });
});
