import { describe, expect, it } from "vitest";

import { MockSearchProvider } from "@/server/search/providers/mock-search.provider";

import type { SearchProvider } from "@/server/search/types/search-provider";
import { searchResultsSchema } from "@/server/search/search-result.schema";

describe("MockSearchProvider", () => {
  const provider = new MockSearchProvider();

  describe("provider contract", () => {
    it("implements the SearchProvider interface", () => {
      const searchProvider: SearchProvider = provider;

      expect(searchProvider.name).toBe("mock-search");
      expect(typeof searchProvider.search).toBe("function");
    });
  });

  describe("search", () => {
    it("returns matching search results", async () => {
      const results = await provider.search({
        query: "workflow automation",
        limit: 10,
      });

      expect(results.length).toBeGreaterThan(0);

      expect(results[0]?.title).toBe(
        "Introduction to Workflow Automation Platforms",
      );
    });

    it("returns results conforming to the normalized schema", async () => {
      const results = await provider.search({
        query: "workflow automation",
        limit: 10,
      });

      expect(() => searchResultsSchema.parse(results)).not.toThrow();
    });

    it("returns results matching the query terms", async () => {
      const results = await provider.search({
        query: "self hosted deployment",
        limit: 10,
      });

      expect(results.length).toBeGreaterThan(0);

      expect(
        results.some((result) =>
          result.title.toLowerCase().includes("self-hosted"),
        ),
      ).toBe(true);
    });

    it("returns an empty array for an unrelated query", async () => {
      const results = await provider.search({
        query: "underwater photography",
        limit: 10,
      });

      expect(results).toEqual([]);
    });

    it("returns an empty array for an empty query", async () => {
      const results = await provider.search({
        query: "   ",
        limit: 10,
      });

      expect(results).toEqual([]);
    });

    it("handles case-insensitive queries", async () => {
      const lowercase = await provider.search({
        query: "workflow automation",
        limit: 10,
      });

      const uppercase = await provider.search({
        query: "WORKFLOW AUTOMATION",
        limit: 10,
      });

      expect(uppercase).toEqual(lowercase);
    });

    it("respects the requested result limit", async () => {
      const results = await provider.search({
        query: "workflow automation",
        limit: 2,
      });

      expect(results).toHaveLength(2);
    });

    it("returns no results when the limit is zero", async () => {
      const results = await provider.search({
        query: "workflow automation",
        limit: 0,
      });

      expect(results).toEqual([]);
    });

    it.each([-1, 1.5, 101, NaN, Infinity])(
      "rejects invalid search limits: %s",
      async (limit) => {
        await expect(
          provider.search({
            query: "workflow automation",
            limit,
          }),
        ).rejects.toThrow(RangeError);
      },
    );

    it("returns results in deterministic order", async () => {
      const first = await provider.search({
        query: "workflow automation",
        limit: 10,
      });

      const second = await provider.search({
        query: "workflow automation",
        limit: 10,
      });

      expect(first).toEqual(second);
    });

    it("returns results with the correct provider name", async () => {
      const results = await provider.search({
        query: "workflow automation",
        limit: 10,
      });

      expect(results.every((result) => result.provider === provider.name)).toBe(
        true,
      );
    });

    it("returns normalized search result objects", async () => {
      const results = await provider.search({
        query: "workflow automation",
        limit: 10,
      });

      for (const result of results) {
        expect(result.title.length).toBeGreaterThan(0);
        expect(result.url).toMatch(/^https?:\/\//);
        expect(result.domain).toBe("example.com");
        expect(
          result.publishedAt === null || result.publishedAt instanceof Date,
        ).toBe(true);
      }
    });

    it("does not expose mutable references to stored dates", async () => {
      const first = await provider.search({
        query: "workflow automation",
        limit: 10,
      });

      const second = await provider.search({
        query: "workflow automation",
        limit: 10,
      });

      const firstDate = first[0]?.publishedAt;
      const secondDate = second[0]?.publishedAt;

      expect(firstDate).toBeInstanceOf(Date);
      expect(secondDate).toBeInstanceOf(Date);
      expect(firstDate).not.toBe(secondDate);
    });
  });
});
