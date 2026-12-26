import "server-only";

import z from "zod";

import { searchErrors } from "../errors/search.errors";

import { searchResultSchema, type SearchResult } from "../search-result.schema";

import type { SearchParams, SearchProvider } from "../types/search-provider";

const TAVILY_API_URL = "https://api.tavily.com/search";

const DEFAULT_TIMEOUT_MS = 15_000;

const MAX_TIMEOUT_MS = 60_000;

const MAX_DESCRIPTION_LENGTH = 5_000;

const tavilyResponseSchema = z.object({
  results: z.array(
    z.object({
      title: z.string(),
      url: z.string(),
      content: z.string().nullish(),
      published_date: z.string().nullish(),
    }),
  ),
});

export interface TavilySearchProviderOptions {
  apiKey?: string;
  timeoutMs?: number;
  fetch?: typeof globalThis.fetch;
}

function parsePublishedDate(value: string | null | undefined): Date | null {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? null : date;
}

function normalizeUrl(url: string): {
  url: string;
  domain: string;
} | null {
  try {
    const parsed = new URL(url);

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }

    if (!parsed.hostname) {
      return null;
    }

    return {
      url: parsed.href,
      domain: parsed.hostname.toLowerCase(),
    };
  } catch {
    return null;
  }
}

function parseRetryAfter(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }

  const seconds = Number(value);

  if (Number.isFinite(seconds) && seconds >= 0) {
    return seconds * 1000;
  }

  const retryDate = Date.parse(value);

  if (Number.isNaN(retryDate)) {
    return undefined;
  }

  return Math.max(0, retryDate - Date.now());
}

export class TavilySearchProvider implements SearchProvider {
  readonly name = "tavily";

  private readonly apiKey: string | undefined;

  private readonly timeoutMs: number;

  private readonly fetchImpl: typeof globalThis.fetch;

  constructor(options: TavilySearchProviderOptions = {}) {
    this.apiKey = options.apiKey ?? process.env.TAVILY_API_KEY;

    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    this.fetchImpl = options.fetch ?? globalThis.fetch;

    if (
      !Number.isInteger(this.timeoutMs) ||
      this.timeoutMs < 1 ||
      this.timeoutMs > MAX_TIMEOUT_MS
    ) {
      throw new RangeError(
        `timeoutMs must be an integer between 1 and ${MAX_TIMEOUT_MS}.`,
      );
    }
  }

  async search(params: SearchParams): Promise<SearchResult[]> {
    if (!this.apiKey?.trim()) {
      throw searchErrors.configuration({
        provider: this.name,
      });
    }

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, this.timeoutMs);

    let response: Response;

    try {
      response = await this.fetchImpl(TAVILY_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          query: params.query,
          search_depth: "basic",
          max_results: params.limit,
          include_answer: false,
          include_raw_content: false,
          include_images: false,
        }),
        signal: controller.signal,
        cache: "no-store",
      });
    } catch (error) {
      clearTimeout(timeout);

      if (controller.signal.aborted) {
        throw searchErrors.timeout({
          provider: this.name,
          cause: error,
        });
      }

      throw searchErrors.providerUnavailable({
        provider: this.name,
        cause: error,
      });
    }

    if (!response.ok) {
      clearTimeout(timeout);

      const retryAfterMs = parseRetryAfter(response.headers.get("retry-after"));

      if (response.status === 429) {
        throw searchErrors.rateLimited({
          provider: this.name,
          retryAfterMs,
        });
      }

      if (response.status === 408 || response.status === 504) {
        throw searchErrors.timeout({
          provider: this.name,
        });
      }

      if (response.status >= 500) {
        throw searchErrors.providerUnavailable({
          provider: this.name,
        });
      }

      throw searchErrors.providerError({
        provider: this.name,
      });
    }

    let rawResponse: unknown;

    try {
      rawResponse = await response.json();
    } catch (error) {
      if (controller.signal.aborted) {
        throw searchErrors.timeout({
          provider: this.name,
          cause: error,
        });
      }

      throw searchErrors.invalidResponse({
        provider: this.name,
        cause: error,
      });
    } finally {
      clearTimeout(timeout);
    }

    const parsedResponse = tavilyResponseSchema.safeParse(rawResponse);

    if (!parsedResponse.success) {
      throw searchErrors.invalidResponse({
        provider: this.name,
        cause: parsedResponse.error,
      });
    }

    const normalizedResults: SearchResult[] = [];

    for (const result of parsedResponse.data.results) {
      const normalizedUrl = normalizeUrl(result.url);

      if (!normalizedUrl) {
        throw searchErrors.invalidResponse({
          provider: this.name,
        });
      }

      const description = result.content?.trim() || null;

      const normalizedResult = {
        title: result.title.trim(),
        url: normalizedUrl.url,
        description: description
          ? description.slice(0, MAX_DESCRIPTION_LENGTH)
          : null,
        domain: normalizedUrl.domain,
        publishedAt: parsePublishedDate(result.published_date),
        provider: this.name,
      };

      const validatedResult = searchResultSchema.safeParse(normalizedResult);

      if (!validatedResult.success) {
        throw searchErrors.invalidResponse({
          provider: this.name,
          cause: validatedResult.error,
        });
      }

      normalizedResults.push(validatedResult.data);
    }

    if (normalizedResults.length > params.limit) {
      throw searchErrors.invalidResponse({
        provider: this.name,
      });
    }

    return normalizedResults;
  }
}
