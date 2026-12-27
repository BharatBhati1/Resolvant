import "server-only";

import type { SearchProvider } from "./search-provider";
import type { SearchResult } from "./search.types";

import { createSearchProvider } from "./search.factory";

export interface SearchServiceOptions {
  provider?: SearchProvider;
}

function canonicaliseUrl(value: string): string | null {
  try {
    const url = new URL(value);

    if (!["http:", "https:"].includes(url.protocol)) {
      return null;
    }

    url.hash = "";

    // Remove common tracking parameters.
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
