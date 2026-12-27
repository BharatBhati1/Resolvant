import { describe, expect, it, vi } from "vitest";

import { searchWeb } from "@/server/search/search.service";
import type { SearchProvider } from "@/server/search/search-provider";

describe("searchWeb", () => {
  const provider: SearchProvider = {
    search: vi.fn().mockResolvedValue([
      {
        title: "Example",
        url: "https://example.com/article?utm_source=test",
        snippet: "Example content",
        domain: "example.com",
        publishedAt: null,
      },
      {
        title: "Example duplicate",
        url: "https://example.com/article",
        snippet: "Duplicate content",
        domain: "example.com",
        publishedAt: null,
      },
    ]),
  };

  it("normalises and removes duplicate URLs", async () => {
    const results = await searchWeb("example research", 5, { provider });

    expect(results).toHaveLength(1);

    expect(results[0]?.url).toBe("https://example.com/article");
  });

  it("rejects invalid search queries", async () => {
    await expect(searchWeb("ab", 5, { provider })).rejects.toThrow(
      "at least 3 characters",
    );
  });

  it("rejects invalid result limits", async () => {
    await expect(
      searchWeb("example research", 25, { provider }),
    ).rejects.toThrow("between 1 and 20");
  });

  it("passes the query and limit to the provider", async () => {
    await searchWeb("  example research  ", 5, { provider });

    expect(provider.search).toHaveBeenCalledWith({
      query: "example research",
      limit: 5,
    });
  });
});
