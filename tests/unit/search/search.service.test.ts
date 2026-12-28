import { beforeEach, describe, expect, it, vi } from "vitest";

import type { SearchProvider } from "@/server/search/search-provider";
import type { SearchResult } from "@/server/search/search.types";

import { searchWeb, searchResearch } from "@/server/search/search.service";
import { getResearchPlan } from "@/server/planning/planning.service";
import { searchRepository } from "@/server/search/search.repository";

vi.mock("@/server/planning/planning.service", () => ({
  getResearchPlan: vi.fn(),
}));

vi.mock("@/server/search/search.repository", () => ({
  searchRepository: {
    saveDiscoveredSources: vi.fn(),
    getResearchSources: vi.fn(),
  },
}));

vi.mock("@/server/sources/source.repository", () => ({
  sourceRepository: {
    saveDiscoveredSources: vi.fn(),
    getResearchSources: vi.fn(),
    getSourceById: vi.fn(),
    updateSource: vi.fn(),
    updateSourceStatus: vi.fn(),
  },
}));

const mockGetResearchPlan = vi.mocked(getResearchPlan);

const mockSaveDiscoveredSources = vi.mocked(
  searchRepository.saveDiscoveredSources,
);

const createResult = (overrides: Partial<SearchResult> = {}): SearchResult => ({
  title: "Example Article",
  url: "https://example.com/article",
  snippet: "Example research content",
  domain: "example.com",
  publishedAt: null,
  ...overrides,
});

const createPlan = (
  status: "draft" | "approved" = "approved",
  queries = [
    "n8n architecture documentation",
    "n8n integrations documentation",
    "n8n pricing and licensing",
  ],
) =>
  ({
    id: "plan-123",
    researchProjectId: "research-123",
    status,
    planData: {
      objective: "Research n8n architecture and integrations.",
      topics: ["Architecture"],
      subQuestions: ["How does n8n work?"],
      searchQueries: queries,
      inclusionCriteria: ["Official documentation"],
      exclusionCriteria: ["Unverified sources"],
      completionCriteria: ["Research completed"],
    },
  }) as Awaited<ReturnType<typeof getResearchPlan>>;

describe("searchWeb", () => {
  let provider: SearchProvider;

  beforeEach(() => {
    vi.clearAllMocks();

    provider = {
      search: vi.fn().mockResolvedValue([
        createResult({
          url: "https://example.com/article?utm_source=test",
        }),
        createResult({
          title: "Duplicate Article",
          url: "https://example.com/article",
        }),
      ]),
    };
  });

  it("normalises URLs and removes duplicate results", async () => {
    const results = await searchWeb("example research", 5, {
      provider,
    });

    expect(results).toHaveLength(1);

    expect(results[0]?.url).toBe("https://example.com/article");
  });

  it("rejects queries shorter than three characters", async () => {
    await expect(searchWeb("ab", 5, { provider })).rejects.toThrow(
      "at least 3 characters",
    );
  });

  it("rejects invalid result limits", async () => {
    await expect(
      searchWeb("example research", 25, { provider }),
    ).rejects.toThrow("between 1 and 20");
  });

  it("passes the trimmed query and limit to the provider", async () => {
    await searchWeb("  example research  ", 5, {
      provider,
    });

    expect(provider.search).toHaveBeenCalledWith({
      query: "example research",
      limit: 5,
    });
  });

  it("removes invalid URLs", async () => {
    const invalidProvider: SearchProvider = {
      search: vi.fn().mockResolvedValue([
        createResult({
          url: "javascript:alert(1)",
        }),
        createResult({
          url: "https://example.com/valid",
        }),
      ]),
    };

    const results = await searchWeb("example research", 5, {
      provider: invalidProvider,
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.url).toBe("https://example.com/valid");
  });
});

describe("searchResearch", () => {
  let provider: SearchProvider;

  let saveRepository: {
    saveDiscoveredSources: typeof searchRepository.saveDiscoveredSources;
  };

  beforeEach(() => {
    vi.clearAllMocks();

    provider = {
      search: vi.fn().mockImplementation(async ({ query }) => [
        createResult({
          title: `${query} result`,
          url: `https://example.com/${encodeURIComponent(query)}`,
        }),
      ]),
    };

    saveRepository = {
      saveDiscoveredSources: vi
        .fn()
        .mockImplementation(async (_researchId, results) =>
          results.map((result: SearchResult, index: number) => ({
            ...result,
            id: `source-${index}`,
          })),
        ),
    };

    mockGetResearchPlan.mockResolvedValue(
      createPlan() as Awaited<ReturnType<typeof getResearchPlan>>,
    );

    mockSaveDiscoveredSources.mockResolvedValue([]);
  });

  it("executes all approved plan search queries", async () => {
    const result = await searchResearch("research-123", "user-123", {
      provider,
      repository: saveRepository,
    });

    expect(result.totalQueries).toBe(3);
    expect(result.completedQueries).toBe(3);

    expect(provider.search).toHaveBeenCalledTimes(3);
  });

  it("uses five results per query", async () => {
    await searchResearch("research-123", "user-123", {
      provider,
      repository: saveRepository,
    });

    expect(provider.search).toHaveBeenCalledWith({
      query: "n8n architecture documentation",
      limit: 5,
    });
  });

  it("rejects plans that are not approved", async () => {
    mockGetResearchPlan.mockResolvedValue(
      createPlan("draft") as Awaited<ReturnType<typeof getResearchPlan>>,
    );

    await expect(
      searchResearch("research-123", "user-123", {
        provider,
        repository: saveRepository,
      }),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      statusCode: 409,
    });

    expect(provider.search).not.toHaveBeenCalled();
  });

  it("limits execution to five queries", async () => {
    mockGetResearchPlan.mockResolvedValue(
      createPlan("approved", [
        "query one",
        "query two",
        "query three",
        "query four",
        "query five",
        "query six",
      ]) as Awaited<ReturnType<typeof getResearchPlan>>,
    );

    const result = await searchResearch("research-123", "user-123", {
      provider,
      repository: saveRepository,
    });

    expect(result.totalQueries).toBe(5);
    expect(provider.search).toHaveBeenCalledTimes(5);
  });

  it("rejects invalid concurrency", async () => {
    await expect(
      searchResearch("research-123", "user-123", {
        provider,
        repository: saveRepository,
        concurrency: 10,
      }),
    ).rejects.toThrow("Search concurrency");

    expect(provider.search).not.toHaveBeenCalled();
  });

  it("deduplicates sources across multiple queries", async () => {
    const duplicateProvider: SearchProvider = {
      search: vi.fn().mockResolvedValue([
        createResult({
          url: "https://example.com/article",
        }),
      ]),
    };

    const result = await searchResearch("research-123", "user-123", {
      provider: duplicateProvider,
      repository: saveRepository,
    });

    expect(result.totalResults).toBe(3);
    expect(result.uniqueSources).toBe(1);
  });

  it("tracks which queries discovered each source", async () => {
    const duplicateProvider: SearchProvider = {
      search: vi.fn().mockResolvedValue([
        createResult({
          url: "https://example.com/article",
        }),
      ]),
    };

    const result = await searchResearch("research-123", "user-123", {
      provider: duplicateProvider,
      repository: saveRepository,
    });

    expect(result.results[0]?.queries).toHaveLength(3);

    expect(result.results[0]?.queries).toEqual([
      "n8n architecture documentation",
      "n8n integrations documentation",
      "n8n pricing and licensing",
    ]);
  });

  it("persists discovered sources", async () => {
    const result = await searchResearch("research-123", "user-123", {
      provider,
      repository: saveRepository,
    });

    expect(saveRepository.saveDiscoveredSources).toHaveBeenCalledTimes(1);

    expect(saveRepository.saveDiscoveredSources).toHaveBeenCalledWith(
      "research-123",
      expect.arrayContaining([
        expect.objectContaining({
          canonicalUrl: expect.any(String),
          title: expect.any(String),
          domain: expect.any(String),
        }),
      ]),
    );

    expect(result.savedSources).toBe(3);
  });

  it("does not persist results when no results are found", async () => {
    const emptyProvider: SearchProvider = {
      search: vi.fn().mockResolvedValue([]),
    };

    const result = await searchResearch("research-123", "user-123", {
      provider: emptyProvider,
      repository: saveRepository,
    });

    expect(result.totalResults).toBe(0);
    expect(result.uniqueSources).toBe(0);

    expect(saveRepository.saveDiscoveredSources).toHaveBeenCalledWith(
      "research-123",
      [],
    );
  });

  it("reports newly saved source count separately", async () => {
    const repository = {
      saveDiscoveredSources: vi.fn().mockResolvedValue([{ id: "source-1" }]),
    };

    const result = await searchResearch("research-123", "user-123", {
      provider,
      repository,
    });

    expect(result.uniqueSources).toBe(3);
    expect(result.savedSources).toBe(1);
  });

  it("propagates provider failures", async () => {
    const failingProvider: SearchProvider = {
      search: vi.fn().mockRejectedValue(new Error("Tavily unavailable")),
    };

    await expect(
      searchResearch("research-123", "user-123", {
        provider: failingProvider,
        repository: saveRepository,
      }),
    ).rejects.toThrow("Tavily unavailable");

    expect(saveRepository.saveDiscoveredSources).not.toHaveBeenCalled();
  });

  it("propagates database persistence failures", async () => {
    const failingRepository = {
      saveDiscoveredSources: vi
        .fn()
        .mockRejectedValue(new Error("Database unavailable")),
    };

    await expect(
      searchResearch("research-123", "user-123", {
        provider,
        repository: failingRepository,
      }),
    ).rejects.toThrow("Database unavailable");
  });

  it("returns the research project ID", async () => {
    const result = await searchResearch("research-123", "user-123", {
      provider,
      repository: saveRepository,
    });

    expect(result.researchId).toBe("research-123");
  });
});
