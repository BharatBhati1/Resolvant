import "server-only";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";
import { getResearchPlan } from "@/server/planning/planning.service";

import type { SearchProvider } from "./search-provider";
import type { SearchResult } from "./search.types";

import { createSearchProvider } from "./search.factory";
import { sourceRepository } from "@/server/sources/source.repository";

export interface SearchServiceOptions {
  provider?: SearchProvider;
  concurrency?: number;
  repository?: Pick<typeof sourceRepository, "saveDiscoveredSources">;
}

export interface ResearchSearchResult extends SearchResult {
  canonicalUrl: string;
  queries: string[];
}

export interface ResearchSearchResponse {
  researchId: string;
  totalQueries: number;
  completedQueries: number;
  totalResults: number;
  uniqueSources: number;
  savedSources: number;
  results: ResearchSearchResult[];
}

const MAX_QUERIES = 5;
const RESULTS_PER_QUERY = 5;
const DEFAULT_CONCURRENCY = 3;

function canonicaliseUrl(value: string): string | null {
  try {
    const url = new URL(value);

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    url.hash = "";

    for (const key of [...url.searchParams.keys()]) {
      if (
        key.toLowerCase().startsWith("utm_") ||
        ["gclid", "fbclid"].includes(key.toLowerCase())
      ) {
        url.searchParams.delete(key);
      }
    }

    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Execute multiple search queries with limited concurrency.
 */
async function executeQueries(
  queries: string[],
  provider: SearchProvider,
  concurrency: number,
): Promise<{ query: string; results: SearchResult[] }[]> {
  const results = new Array<{
    query: string;
    results: SearchResult[];
  }>(queries.length);

  let nextIndex = 0;

  async function worker() {
    while (true) {
      const index = nextIndex++;

      if (index >= queries.length) {
        return;
      }

      const query = queries[index];

      if (!query) {
        continue;
      }

      const queryResults = await searchWeb(query, RESULTS_PER_QUERY, {
        provider,
      });

      results[index] = {
        query,
        results: queryResults,
      };
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, queries.length) }, () =>
      worker(),
    ),
  );

  return results;
}

/**
 * Execute a single web search.
 */
export async function searchWeb(
  query: string,
  limit = 5,
  options: SearchServiceOptions = {},
): Promise<SearchResult[]> {
  const normalisedQuery = query.trim();

  if (normalisedQuery.length < 3) {
    throw new Error("Search query must contain at least 3 characters.");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new Error("Search limit must be between 1 and 20.");
  }

  const provider = options.provider ?? createSearchProvider();

  const results = await provider.search({
    query: normalisedQuery,
    limit,
  });

  const uniqueResults = new Map<string, SearchResult>();

  for (const result of results) {
    const canonicalUrl = canonicaliseUrl(result.url);

    if (!canonicalUrl || uniqueResults.has(canonicalUrl)) {
      continue;
    }

    const parsedUrl = new URL(canonicalUrl);

    uniqueResults.set(canonicalUrl, {
      ...result,
      url: canonicalUrl,
      title: result.title.trim(),
      snippet: result.snippet?.trim() || null,
      domain: parsedUrl.hostname.toLowerCase(),
    });

    if (uniqueResults.size >= limit) {
      break;
    }
  }

  return [...uniqueResults.values()];
}

/**
 * Execute all approved research plan search queries.
 *
 * Retrieves the approved plan, searches the web,
 * combines results, deduplicates sources and
 * persists newly discovered sources.
 */
export async function searchResearch(
  researchId: string,
  userId: string,
  options: SearchServiceOptions = {},
): Promise<ResearchSearchResponse> {
  // 1. Retrieve the user's research plan.
  const plan = await getResearchPlan(researchId, userId);

  // 2. Require an approved plan.
  if (plan.status !== "approved") {
    throw new AppError({
      code: ERROR_CODES.CONFLICT,
      message: "Research plan must be approved before searching.",
      statusCode: 409,
    });
  }

  // 3. Read existing approved search queries.
  const queries = plan.planData.searchQueries.slice(0, MAX_QUERIES);

  if (queries.length === 0) {
    throw new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: "The approved research plan contains no search queries.",
      statusCode: 400,
    });
  }

  // 4. Validate concurrency.
  const concurrency = options.concurrency ?? DEFAULT_CONCURRENCY;

  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 5) {
    throw new Error("Search concurrency must be between 1 and 5.");
  }

  // 5. Select provider once for the complete execution.
  const provider = options.provider ?? createSearchProvider();

  // 6. Execute searches.
  const queryResults = await executeQueries(queries, provider, concurrency);

  // 7. Combine and deduplicate results across queries.
  const uniqueResults = new Map<string, ResearchSearchResult>();

  let totalResults = 0;

  for (const { query, results } of queryResults) {
    totalResults += results.length;

    for (const result of results) {
      const canonicalUrl = canonicaliseUrl(result.url);

      if (!canonicalUrl) {
        continue;
      }

      const existing = uniqueResults.get(canonicalUrl);

      if (existing) {
        if (!existing.queries.includes(query)) {
          existing.queries.push(query);
        }

        continue;
      }

      const parsedUrl = new URL(canonicalUrl);

      uniqueResults.set(canonicalUrl, {
        ...result,
        canonicalUrl,
        domain: parsedUrl.hostname.toLowerCase(),
        queries: [query],
      });
    }
  }

  // 8. Prepare unique sources for persistence.
  const results = [...uniqueResults.values()];

  // 9. Persist discovered sources.
  const repository = options.repository ?? sourceRepository;

  const savedSources = await repository.saveDiscoveredSources(
    researchId,
    results.map(({ canonicalUrl, queries: _queries, ...result }) => ({
      ...result,
      url: result.url,
      canonicalUrl,
    })),
  );

  // 10. Return search and persistence statistics.
  return {
    researchId,
    totalQueries: queries.length,
    completedQueries: queryResults.length,
    totalResults,
    uniqueSources: results.length,
    savedSources: savedSources.length,
    results,
  };
}
