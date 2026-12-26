import type { SearchResult } from "../search-result.schema";
import type { SearchParams, SearchProvider } from "../types/search-provider";

/**
 * Deterministic search fixtures for local development and testing.
 *
 * These are illustrative results, not actual web search results.
 * Reserved example.com URLs prevent accidentally presenting
 * mock results as genuine external sources.
 */
const MOCK_SEARCH_RESULTS: SearchResult[] = [
  {
    title: "Introduction to Workflow Automation Platforms",
    url: "https://example.com/research/workflow-automation",
    description:
      "An overview of workflow automation platforms, their architectures, capabilities and common use cases.",
    domain: "example.com",
    publishedAt: new Date("2025-01-15T00:00:00.000Z"),
    provider: "mock-search",
  },
  {
    title: "Open Source Workflow Automation Architecture",
    url: "https://example.com/docs/automation-architecture",
    description:
      "Explore self-hosted workflow automation architectures, execution engines and deployment models.",
    domain: "example.com",
    publishedAt: new Date("2025-02-10T00:00:00.000Z"),
    provider: "mock-search",
  },
  {
    title: "Comparing Workflow Automation Integrations",
    url: "https://example.com/research/automation-integrations",
    description:
      "A comparison of API integrations, application connectors, webhooks and extensibility in automation platforms.",
    domain: "example.com",
    publishedAt: new Date("2025-03-05T00:00:00.000Z"),
    provider: "mock-search",
  },
  {
    title: "Self-Hosted Software Deployment Models",
    url: "https://example.com/guides/self-hosted-deployment",
    description:
      "An introduction to self-hosted software deployment, infrastructure requirements and operational considerations.",
    domain: "example.com",
    publishedAt: null,
    provider: "mock-search",
  },
  {
    title: "Understanding Open Source Software Licensing",
    url: "https://example.com/guides/open-source-licensing",
    description:
      "An overview of common open source licenses and their implications for commercial software usage.",
    domain: "example.com",
    publishedAt: new Date("2025-04-12T00:00:00.000Z"),
    provider: "mock-search",
  },
  {
    title: "Workflow Automation Scalability and Performance",
    url: "https://example.com/research/automation-scalability",
    description:
      "Explore workflow execution performance, horizontal scaling, distributed processing and reliability.",
    domain: "example.com",
    publishedAt: new Date("2025-05-20T00:00:00.000Z"),
    provider: "mock-search",
  },
  {
    title: "Introduction to API Integration Patterns",
    url: "https://example.com/docs/api-integration-patterns",
    description:
      "Common API integration patterns, authentication approaches, webhooks and service communication.",
    domain: "example.com",
    publishedAt: null,
    provider: "mock-search",
  },
  {
    title: "Evaluating Software Pricing Models",
    url: "https://example.com/research/software-pricing-models",
    description:
      "Compare subscription pricing, usage-based pricing, licensing and enterprise software costs.",
    domain: "example.com",
    publishedAt: new Date("2025-06-18T00:00:00.000Z"),
    provider: "mock-search",
  },
];

/**
 * Normalize text for simple, deterministic matching.
 */
function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Calculate the relevance score of a search result.
 *
 * Title matches receive more weight than description matches.
 */
function calculateRelevance(
  queryTerms: string[],
  result: SearchResult,
): number {
  const title = normalizeText(result.title);
  const description = normalizeText(result.description ?? "");
  const domain = normalizeText(result.domain);

  return queryTerms.reduce((score, term) => {
    let termScore = 0;

    if (title.includes(term)) {
      termScore += 3;
    }

    if (description.includes(term)) {
      termScore += 1;
    }

    if (domain.includes(term)) {
      termScore += 1;
    }

    return score + termScore;
  }, 0);
}

export class MockSearchProvider implements SearchProvider {
  readonly name = "mock-search";

  async search({ query, limit }: SearchParams): Promise<SearchResult[]> {
    if (!Number.isInteger(limit) || limit < 0 || limit > 100) {
      throw new RangeError(
        "Search limit must be an integer between 0 and 100.",
      );
    }

    const normalizedQuery = normalizeText(query);

    if (!normalizedQuery || limit === 0) {
      return [];
    }

    const queryTerms = normalizedQuery.split(/\s+/);

    return MOCK_SEARCH_RESULTS.map((result, index) => ({
      result,
      index,
      score: calculateRelevance(queryTerms, result),
    }))
      .filter(({ score }) => score > 0)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .slice(0, limit)
      .map(({ result }) => ({
        ...result,
        publishedAt: result.publishedAt ? new Date(result.publishedAt) : null,
      }));
  }
}
