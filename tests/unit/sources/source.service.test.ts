import { describe, expect, it, vi } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { SourceService } from "@/server/sources/source.service";
import type { SourceRepository } from "@/server/sources/source.repository";
import type { SearchService } from "@/server/search/search.service";
import type { SearchResult } from "@/server/search/search-result.schema";

const createSearchResult = (
  overrides: Partial<SearchResult> = {},
): SearchResult => ({
  title: "Example documentation",
  url: "https://example.com/docs",
  description: "Example documentation page.",
  domain: "example.com",
  publishedAt: null,
  provider: "test-provider",
  ...overrides,
});

function createSearchService(
  search: (params: { query: string; limit: number }) => Promise<SearchResult[]>,
): Pick<SearchService, "search"> {
  return { search };
}

function createSourceRepository(
  create: (
    input: Record<string, unknown>,
  ) => Promise<Record<string, unknown> | null>,
): Pick<SourceRepository, "create"> {
  return { create } as unknown as Pick<SourceRepository, "create">;
}

describe("SourceService", () => {
  describe("successful discovery", () => {
    it("persists sources from a single successful query", async () => {
      const results = [createSearchResult()];
      const searchService = createSearchService(vi.fn(async () => results));
      const created: Array<Record<string, unknown>> = [];
      const sourceRepository = createSourceRepository(
        vi.fn(async (input) => {
          created.push(input);
          return { id: "src-1" };
        }),
      );

      const service = new SourceService(searchService, sourceRepository);

      const result = await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["test query"],
      });

      expect(result.sourcesCreated).toBe(1);
      expect(result.duplicatesSkipped).toBe(0);
      expect(result.resultsFound).toBe(1);
      expect(result.uniqueResults).toBe(1);
      expect(result.queriesExecuted).toBe(1);
      expect(created).toHaveLength(1);
      expect(created[0]!.url).toBe("https://example.com/docs");
    });

    it("collects results from multiple successful queries", async () => {
      const searchService = createSearchService(
        vi.fn(async ({ query }) => {
          if (query === "query one") {
            return [
              createSearchResult({
                title: "Result A",
                url: "https://a.com/page",
                domain: "a.com",
              }),
            ];
          }
          return [
            createSearchResult({
              title: "Result B",
              url: "https://b.com/page",
              domain: "b.com",
            }),
          ];
        }),
      );
      const sourceRepository = createSourceRepository(
        vi.fn(async () => ({ id: "src" })),
      );

      const service = new SourceService(searchService, sourceRepository);

      const result = await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["query one", "query two"],
      });

      expect(result.queriesExecuted).toBe(2);
      expect(result.resultsFound).toBe(2);
      expect(result.uniqueResults).toBe(2);
      expect(result.sourcesCreated).toBe(2);
    });
  });

  describe("deduplication", () => {
    it("inserts only one source for duplicate URLs across queries", async () => {
      const searchService = createSearchService(
        vi.fn(async () => [
          createSearchResult({
            url: "https://example.com/same",
            domain: "example.com",
          }),
        ]),
      );
      const create = vi.fn(async () => ({ id: "src-1" }));
      const sourceRepository = createSourceRepository(create);

      const service = new SourceService(searchService, sourceRepository);

      const result = await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["query one", "query two"],
      });

      expect(result.uniqueResults).toBe(1);
      expect(result.sourcesCreated).toBe(1);
      expect(create).toHaveBeenCalledTimes(1);
    });

    it("skips duplicates when the repository returns null", async () => {
      const searchService = createSearchService(
        vi.fn(async () => [createSearchResult()]),
      );
      const sourceRepository = createSourceRepository(vi.fn(async () => null));

      const service = new SourceService(searchService, sourceRepository);

      const result = await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["test query"],
      });

      expect(result.sourcesCreated).toBe(0);
      expect(result.duplicatesSkipped).toBe(1);
    });

    it("executes duplicate input queries only once", async () => {
      const search = vi.fn(async () => [createSearchResult()]);
      const searchService = createSearchService(search);
      const sourceRepository = createSourceRepository(
        vi.fn(async () => ({ id: "src-1" })),
      );

      const service = new SourceService(searchService, sourceRepository);

      await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["same query", "same query", "same query"],
      });

      expect(search).toHaveBeenCalledTimes(1);
    });

    it("allows the same canonical URL in different research projects", async () => {
      const searchService = createSearchService(
        vi.fn(async () => [createSearchResult()]),
      );
      const createdInputs: Array<Record<string, unknown>> = [];
      const sourceRepository = createSourceRepository(
        vi.fn(async (input) => {
          createdInputs.push(input);
          return { id: "src-1" };
        }),
      );

      const service = new SourceService(searchService, sourceRepository);

      const projectA = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";
      const projectB = "b2c3d4e5-f6a7-8901-bcde-f12345678901";

      await service.discoverSources({
        researchProjectId: projectA,
        queries: ["test"],
      });

      await service.discoverSources({
        researchProjectId: projectB,
        queries: ["test"],
      });

      expect(createdInputs).toHaveLength(2);
      expect(createdInputs[0]!.researchProjectId).toBe(projectA);
      expect(createdInputs[1]!.researchProjectId).toBe(projectB);
    });
  });

  describe("query failures", () => {
    it("continues other queries when one fails", async () => {
      const searchService = createSearchService(
        vi.fn(async ({ query }) => {
          if (query === "failing query") {
            throw new Error("Provider down");
          }
          return [
            createSearchResult({
              url: "https://ok.com/page",
              domain: "ok.com",
            }),
          ];
        }),
      );
      const sourceRepository = createSourceRepository(
        vi.fn(async () => ({ id: "src-1" })),
      );

      const service = new SourceService(searchService, sourceRepository);

      const result = await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["failing query", "working query"],
      });

      expect(result.queriesExecuted).toBe(1);
      expect(result.failedQueries).toHaveLength(1);
      expect(result.failedQueries[0]!.query).toBe("failing query");
      expect(result.sourcesCreated).toBe(1);
    });

    it("throws AppError 502 when all queries fail", async () => {
      const searchService = createSearchService(
        vi.fn(async () => {
          throw new Error("All providers down");
        }),
      );
      const sourceRepository = createSourceRepository(
        vi.fn(async () => ({ id: "src" })),
      );

      const service = new SourceService(searchService, sourceRepository);

      await expect(
        service.discoverSources({
          researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
          queries: ["query one", "query two"],
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.EXTERNAL_SERVICE_ERROR,
        statusCode: 502,
      });
    });
  });

  describe("URL canonicalization", () => {
    it("rejects results with invalid URLs", async () => {
      const searchService = createSearchService(
        vi.fn(async () => [
          createSearchResult({
            url: "not-a-url",
            domain: "not-a-url",
          }),
        ]),
      );
      const create = vi.fn(async () => ({ id: "src" }));
      const sourceRepository = createSourceRepository(create);

      const service = new SourceService(searchService, sourceRepository);

      const result = await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["test"],
      });

      expect(result.invalidResults).toBe(1);
      expect(result.uniqueResults).toBe(0);
      expect(result.sourcesCreated).toBe(0);
      expect(create).not.toHaveBeenCalled();
    });

    it("removes fragments during canonicalization", async () => {
      const searchService = createSearchService(
        vi.fn(async () => [
          createSearchResult({
            url: "https://example.com/page#section",
            domain: "example.com",
          }),
        ]),
      );
      const createdInputs: Array<Record<string, unknown>> = [];
      const sourceRepository = createSourceRepository(
        vi.fn(async (input) => {
          createdInputs.push(input);
          return { id: "src-1" };
        }),
      );

      const service = new SourceService(searchService, sourceRepository);

      const result = await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["test"],
      });

      expect(result.sourcesCreated).toBe(1);
      expect(createdInputs[0]!.canonicalUrl).toBe("https://example.com/page");
    });

    it("rejects unsupported protocols", async () => {
      const searchService = createSearchService(
        vi.fn(async () => [
          createSearchResult({
            url: "ftp://example.com/file",
            domain: "example.com",
          }),
        ]),
      );
      const create = vi.fn(async () => ({ id: "src" }));
      const sourceRepository = createSourceRepository(create);

      const service = new SourceService(searchService, sourceRepository);

      const result = await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["test"],
      });

      expect(result.invalidResults).toBe(1);
      expect(result.sourcesCreated).toBe(0);
      expect(create).not.toHaveBeenCalled();
    });

    it("treats URLs differing only by fragment as duplicates", async () => {
      const searchService = createSearchService(
        vi.fn(async ({ query }) => {
          if (query === "first") {
            return [
              createSearchResult({
                url: "https://example.com/page",
                domain: "example.com",
              }),
            ];
          }
          return [
            createSearchResult({
              url: "https://example.com/page#anchor",
              domain: "example.com",
            }),
          ];
        }),
      );
      const create = vi.fn(async () => ({ id: "src-1" }));
      const sourceRepository = createSourceRepository(create);

      const service = new SourceService(searchService, sourceRepository);

      const result = await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["first", "second"],
      });

      expect(result.uniqueResults).toBe(1);
      expect(result.sourcesCreated).toBe(1);
      expect(create).toHaveBeenCalledTimes(1);
    });
  });

  describe("repository failures", () => {
    it("throws AppError 500 when the repository fails", async () => {
      const searchService = createSearchService(
        vi.fn(async () => [createSearchResult()]),
      );
      const sourceRepository = createSourceRepository(
        vi.fn(async () => {
          throw new Error("DB connection lost");
        }),
      );

      const service = new SourceService(searchService, sourceRepository);

      await expect(
        service.discoverSources({
          researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
          queries: ["test"],
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.INTERNAL_SERVER_ERROR,
        statusCode: 500,
      });
    });
  });

  describe("input validation", () => {
    it("rejects an invalid research project ID", async () => {
      const searchService = createSearchService(vi.fn(async () => []));
      const sourceRepository = createSourceRepository(
        vi.fn(async () => ({ id: "src" })),
      );

      const service = new SourceService(searchService, sourceRepository);

      await expect(
        service.discoverSources({
          researchProjectId: "not-a-uuid",
          queries: ["test"],
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.VALIDATION_ERROR,
        statusCode: 400,
      });
    });

    it("rejects empty queries array", async () => {
      const searchService = createSearchService(vi.fn(async () => []));
      const sourceRepository = createSourceRepository(
        vi.fn(async () => ({ id: "src" })),
      );

      const service = new SourceService(searchService, sourceRepository);

      await expect(
        service.discoverSources({
          researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
          queries: [],
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.VALIDATION_ERROR,
        statusCode: 400,
      });
    });
  });

  describe("concurrency", () => {
    it("respects the configured max concurrency", async () => {
      let active = 0;
      let maxActive = 0;

      const searchService = createSearchService(
        vi.fn(async () => {
          active++;
          maxActive = Math.max(maxActive, active);
          await new Promise((r) => setTimeout(r, 10));
          active--;
          return [];
        }),
      );
      const sourceRepository = createSourceRepository(
        vi.fn(async () => ({ id: "src" })),
      );

      const service = new SourceService(searchService, sourceRepository, {
        maxConcurrentQueries: 2,
      });

      await service.discoverSources({
        researchProjectId: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        queries: ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10"],
      });

      expect(maxActive).toBeLessThanOrEqual(2);
      expect(maxActive).toBeGreaterThan(1);
    });

    it("rejects invalid concurrency options", () => {
      const searchService = createSearchService(vi.fn(async () => []));
      const sourceRepository = createSourceRepository(
        vi.fn(async () => ({ id: "src" })),
      );

      expect(
        () =>
          new SourceService(searchService, sourceRepository, {
            maxConcurrentQueries: 0,
          }),
      ).toThrow(RangeError);

      expect(
        () =>
          new SourceService(searchService, sourceRepository, {
            maxConcurrentQueries: 11,
          }),
      ).toThrow(RangeError);
    });
  });
});
