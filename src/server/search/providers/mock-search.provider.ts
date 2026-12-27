import type { SearchProvider } from "../search-provider";
import type { SearchParams, SearchResult } from "../search.types";

const mockResults: SearchResult[] = [
  {
    title: "Example Platform Documentation",
    url: "https://docs.example.test/platform",
    snippet: "Technical documentation for the example platform.",
    domain: "docs.example.test",
    publishedAt: new Date("2026-01-15T00:00:00Z"),
  },
  {
    title: "Example Platform Architecture",
    url: "https://engineering.example.test/architecture",
    snippet: "An overview of the platform architecture.",
    domain: "engineering.example.test",
    publishedAt: new Date("2026-02-10T00:00:00Z"),
  },
  {
    title: "Example Platform Integrations",
    url: "https://docs.example.test/integrations",
    snippet: "Available integrations and configuration options.",
    domain: "docs.example.test",
    publishedAt: null,
  },
];

export class MockSearchProvider implements SearchProvider {
  async search({ limit }: SearchParams): Promise<SearchResult[]> {
    return mockResults.slice(0, limit).map((result) => ({
      ...result,
    }));
  }
}
