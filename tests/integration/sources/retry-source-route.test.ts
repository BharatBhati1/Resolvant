import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { POST } from "@/app/api/sources/[sourceId]/retry/route";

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

vi.mock("@/server/sources/source.service", () => ({
  retrySourceExtraction: vi.fn(),
}));

import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { getResearchById } from "@/server/services/research.service";
import { sourceRepository } from "@/server/sources/source.repository";
import { retrySourceExtraction } from "@/server/sources/source.service";

const mockHeaders = vi.mocked(headers);
const mockGetSession = vi.mocked(auth.api.getSession);
const mockGetResearch = vi.mocked(getResearchById);
const mockGetSourceById = vi.mocked(sourceRepository.getSourceById);
const mockRetry = vi.mocked(retrySourceExtraction);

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
    extractedContent: null,
    contentHash: null,
    fetchedAt: null,
    extractionVersion: null,
    errorMessage: "Network unavailable",
    status: "failed" as const,
    createdAt: new Date(),
    ...overrides,
  };
}

function createContext(sourceId: string = SOURCE_ID) {
  return {
    params: Promise.resolve({ sourceId }),
  };
}

describe("POST /api/sources/[sourceId]/retry", () => {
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

  it("returns 400 for invalid source ID", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);

    const response = await POST(
      new Request("http://localhost"),
      createContext("invalid"),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
  });

  it("returns 404 when source does not exist", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);
    mockGetSourceById.mockResolvedValue(null);

    const response = await POST(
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

    const response = await POST(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error.code).toBe("RESOURCE_NOT_FOUND");
  });

  it("returns 200 with retry result on success", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);
    mockGetSourceById.mockResolvedValue(createSource() as any);
    mockGetResearch.mockResolvedValue({ id: RESEARCH_ID } as any);

    const retryResult = {
      sourceId: SOURCE_ID,
      status: "extracted" as const,
      title: "Example Article",
      contentHash: "newhash",
    };
    mockRetry.mockResolvedValue(retryResult);

    const response = await POST(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toEqual(retryResult);

    expect(mockRetry).toHaveBeenCalledWith(SOURCE_ID);
  });

  it("returns 409 when source is not in failed status", async () => {
    mockGetSession.mockResolvedValue({ user: { id: USER_ID } } as any);
    mockGetSourceById.mockResolvedValue(
      createSource({ status: "extracted" }) as any,
    );
    mockGetResearch.mockResolvedValue({ id: RESEARCH_ID } as any);

    const response = await POST(
      new Request("http://localhost"),
      createContext(),
    );
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error.code).toBe("CONFLICT");
    expect(body.error.message).toBe("Only failed sources can be retried.");
  });
});
