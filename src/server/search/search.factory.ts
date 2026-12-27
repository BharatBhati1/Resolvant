import "server-only";

import { env } from "@/server/config/env";

import type { SearchProvider } from "./search-provider";
import { MockSearchProvider } from "./providers/mock-search.provider";
import { TavilySearchProvider } from "./providers/tavily-search.provider";

export function createSearchProvider(): SearchProvider {
  switch (env.SEARCH_PROVIDER) {
    case "mock":
      return new MockSearchProvider();

    case "tavily":
      if (!env.TAVILY_API_KEY) {
        throw new Error(
          "TAVILY_API_KEY is required when SEARCH_PROVIDER=tavily.",
        );
      }

      return new TavilySearchProvider({
        apiKey: env.TAVILY_API_KEY,
        timeoutMs: env.SEARCH_TIMEOUT_MS,
      });

    default:
      throw new Error("Unsupported search provider.");
  }
}
