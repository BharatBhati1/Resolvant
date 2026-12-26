import { describe, expect, it, vi } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";

import { AppError } from "@/server/errors/app-error";

import {
  SearchAppError,
  searchErrors,
} from "@/server/search/errors/search.errors";

import { MockSearchProvider } from "@/server/search/providers/mock-search.provider";

import { SearchService } from "@/server/search/search.service";

import type { SearchResult } from "@/server/search/search-result.schema";
import type {
  SearchParams,
  SearchProvider,
} from "@/server/search/types/search-provider";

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

function createProvider(
  search: SearchProvider["search"],
  name = "test-provider",
): SearchProvider {
  return {
    name,
    search,
  };
}

describe("SearchService", () => {
  describe("successful searches", () => {
    it("searches using the configured mock provider", async () => {
      const service = new SearchService(new MockSearchProvider());

      const results = await service.search({
        query: "Open source workflow automation",
        limit: 100,
      });

      expect(Array.isArray(results)).toBe(true);

      for (const result of results) {
        expect(result.title).toBeTruthy();
        expect(result.url).toMatch(/^https?:\/\//);
        expect(result.domain).toBeTruthy();
        expect(result.provider).toBeTruthy();
      }
    });

    it("returns normalized search results", async () => {
      const expectedResults = [
        createSearchResult(),
        createSearchResult({
          title: "Another documentation page",
          url: "https://another.example.com/docs",
          domain: "another.example.com",
        }),
      ];

      const provider = createProvider(vi.fn(async () => expectedResults));

      const service = new SearchService(provider);

      const results = await service.search({
        query: "test query",
        limit: 10,
      });

      expect(results).toEqual(expectedResults);
    });

    it("passes validated parameters to the provider", async () => {
      const search = vi.fn(
        async (_params: SearchParams): Promise<SearchResult[]> => [],
      );

      const service = new SearchService(createProvider(search));

      await service.search({
        query: "  research query  ",
        limit: 5,
      });

      expect(search).toHaveBeenCalledWith({
        query: "research query",
        limit: 5,
      });

      expect(search).toHaveBeenCalledTimes(1);
    });

    it("returns an empty array when the provider finds no results", async () => {
      const provider = createProvider(vi.fn(async () => []));

      const service = new SearchService(provider);

      const results = await service.search({
        query: "query without results",
        limit: 10,
      });

      expect(results).toEqual([]);
    });

    it("preserves nullable fields in search results", async () => {
      const expectedResult = createSearchResult({
        description: null,
        publishedAt: null,
      });

      const service = new SearchService(
        createProvider(vi.fn(async () => [expectedResult])),
      );

      const results = await service.search({
        query: "test query",
        limit: 10,
      });

      expect(results[0].description).toBeNull();
      expect(results[0].publishedAt).toBeNull();
    });

    it("does not modify the provider's returned result data", async () => {
      const expectedResults = [createSearchResult()];

      const service = new SearchService(
        createProvider(vi.fn(async () => expectedResults)),
      );

      const results = await service.search({
        query: "test query",
        limit: 10,
      });

      expect(results).toEqual(expectedResults);
    });
  });

  describe("input validation", () => {
    it.each([
      ["empty query", { query: "", limit: 10 }],
      ["whitespace query", { query: "   ", limit: 10 }],
      ["missing query", { limit: 10 }],
      ["missing limit", { query: "test" }],
      ["zero limit", { query: "test", limit: 0 }],
      ["negative limit", { query: "test", limit: -1 }],
      ["decimal limit", { query: "test", limit: 1.5 }],
      ["limit above maximum", { query: "test", limit: 101 }],
      ["query above maximum", { query: "a".repeat(1001), limit: 10 }],
      ["string limit", { query: "test", limit: "10" }],
      [
        "additional property",
        {
          query: "test",
          limit: 10,
          apiKey: "secret",
        },
      ],
    ])("rejects %s", async (_description, params) => {
      const search = vi.fn(async () => []);

      const service = new SearchService(createProvider(search));

      await expect(service.search(params)).rejects.toMatchObject({
        code: ERROR_CODES.VALIDATION_ERROR,
        statusCode: 400,
      });

      expect(search).not.toHaveBeenCalled();
    });

    it("rejects null parameters", async () => {
      const search = vi.fn(async () => []);

      const service = new SearchService(createProvider(search));

      await expect(service.search(null)).rejects.toBeInstanceOf(AppError);

      expect(search).not.toHaveBeenCalled();
    });

    it("trims whitespace from valid queries", async () => {
      const search = vi.fn(
        async (_params: SearchParams): Promise<SearchResult[]> => [],
      );

      const service = new SearchService(createProvider(search));

      await service.search({
        query: "  test query  ",
        limit: 10,
      });

      expect(search).toHaveBeenCalledWith({
        query: "test query",
        limit: 10,
      });
    });
  });

  describe("provider failures", () => {
    it("normalizes unknown provider errors", async () => {
      const provider = createProvider(
        vi.fn(async () => {
          throw new Error("Internal provider failure");
        }),
      );

      const service = new SearchService(provider);

      await expect(
        service.search({
          query: "test",
          limit: 10,
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.SEARCH_PROVIDER_ERROR,
        statusCode: 502,
      });
    });

    it("preserves already normalized search errors", async () => {
      const originalError = searchErrors.rateLimited({
        provider: "test-provider",
        retryAfterMs: 3000,
      });

      const provider = createProvider(
        vi.fn(async () => {
          throw originalError;
        }),
      );

      const service = new SearchService(provider);

      await expect(
        service.search({
          query: "test",
          limit: 10,
        }),
      ).rejects.toBe(originalError);
    });

    it("preserves existing application errors", async () => {
      const originalError = new AppError({
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
        message: "Service unavailable.",
        statusCode: 503,
      });

      const provider = createProvider(
        vi.fn(async () => {
          throw originalError;
        }),
      );

      const service = new SearchService(provider);

      await expect(
        service.search({
          query: "test",
          limit: 10,
        }),
      ).rejects.toBe(originalError);
    });

    it("does not expose raw provider error messages", async () => {
      const provider = createProvider(
        vi.fn(async () => {
          throw new Error("API key: super-secret-key");
        }),
      );

      const service = new SearchService(provider);

      await expect(
        service.search({
          query: "test",
          limit: 10,
        }),
      ).rejects.toMatchObject({
        message: "Search provider request failed.",
      });
    });

    it("does not call the provider more than once", async () => {
      const search = vi.fn(async () => {
        throw new Error("Provider failure");
      });

      const service = new SearchService(createProvider(search));

      await expect(
        service.search({
          query: "test",
          limit: 10,
        }),
      ).rejects.toBeInstanceOf(SearchAppError);

      expect(search).toHaveBeenCalledTimes(1);
    });
  });

  describe("provider response validation", () => {
    it("rejects malformed provider responses", async () => {
      const invalidResults = [
        {
          title: "",
          url: "not-a-url",
          description: null,
          domain: "",
          publishedAt: null,
          provider: "test-provider",
        },
      ];

      const provider = createProvider(
        vi.fn(async () => invalidResults as unknown as SearchResult[]),
      );

      const service = new SearchService(provider);

      await expect(
        service.search({
          query: "test",
          limit: 10,
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
        statusCode: 502,
      });
    });

    it("rejects non-array provider responses", async () => {
      const provider = createProvider(
        vi.fn(async () => null as unknown as SearchResult[]),
      );

      const service = new SearchService(provider);

      await expect(
        service.search({
          query: "test",
          limit: 10,
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
      });
    });

    it("rejects provider responses with too many results", async () => {
      const provider = createProvider(
        vi.fn(async () => [
          createSearchResult(),
          createSearchResult({
            title: "Second result",
          }),
        ]),
      );

      const service = new SearchService(provider);

      await expect(
        service.search({
          query: "test",
          limit: 1,
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
      });
    });

    it("accepts exactly the requested number of results", async () => {
      const provider = createProvider(
        vi.fn(async () => [
          createSearchResult(),
          createSearchResult({
            title: "Second result",
          }),
        ]),
      );

      const service = new SearchService(provider);

      const results = await service.search({
        query: "test",
        limit: 2,
      });

      expect(results).toHaveLength(2);
    });

    it("rejects invalid publication dates", async () => {
      const invalidResult = {
        ...createSearchResult(),
        publishedAt: "not-a-date",
      };

      const provider = createProvider(
        vi.fn(async () => [invalidResult as unknown as SearchResult]),
      );

      const service = new SearchService(provider);

      await expect(
        service.search({
          query: "test",
          limit: 10,
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
      });
    });

    it("rejects results containing unexpected properties", async () => {
      const invalidResult = {
        ...createSearchResult(),
        apiKey: "secret",
      };

      const provider = createProvider(
        vi.fn(async () => [invalidResult as unknown as SearchResult]),
      );

      const service = new SearchService(provider);

      await expect(
        service.search({
          query: "test",
          limit: 10,
        }),
      ).rejects.toMatchObject({
        code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
      });
    });

    it("preserves the original Zod error as the cause", async () => {
      const provider = createProvider(
        vi.fn(async () => [
          {
            title: "",
            url: "invalid",
          } as unknown as SearchResult,
        ]),
      );

      const service = new SearchService(provider);

      try {
        await service.search({
          query: "test",
          limit: 10,
        });

        expect.fail("Expected search to reject");
      } catch (error) {
        expect(error).toBeInstanceOf(SearchAppError);
        expect(error).toMatchObject({
          code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
        });

        expect(error).toHaveProperty("cause");
      }
    });
  });

  describe("provider result limits", () => {
    it("allows a limit of 1", async () => {
      const service = new SearchService(
        createProvider(vi.fn(async () => [createSearchResult()])),
      );

      const results = await service.search({
        query: "test",
        limit: 1,
      });

      expect(results).toHaveLength(1);
    });

    it("allows a limit of 100", async () => {
      const results = Array.from({ length: 100 }, (_, index) =>
        createSearchResult({
          title: `Result ${index}`,
        }),
      );

      const service = new SearchService(
        createProvider(vi.fn(async () => results)),
      );

      const response = await service.search({
        query: "test",
        limit: 100,
      });

      expect(response).toHaveLength(100);
    });
  });
});
