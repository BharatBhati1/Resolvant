import "server-only";

import z from "zod";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";

import type { SearchProvider } from "../search-provider";
import type { SearchParams, SearchResult } from "../search.types";

const TAVILY_ENDPOINT = "https://api.tavily.com/search";

const tavilyUrlSchema = z
  .string()
  .url()
  .refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === "http:" || protocol === "https:";
  });

const tavilyResponseSchema = z.object({
  results: z.array(
    z.object({
      title: z.string().trim().min(1),
      url: tavilyUrlSchema,
      content: z.string().nullable().optional(),
      published_date: z.string().nullable().optional(),
    }),
  ),
});

export interface TavilySearchProviderOptions {
  apiKey: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}

type SearchProviderErrorCode =
  | typeof ERROR_CODES.SEARCH_CONFIGURATION_ERROR
  | typeof ERROR_CODES.SEARCH_RATE_LIMIT_EXCEEDED
  | typeof ERROR_CODES.SEARCH_PROVIDER_UNAVAILABLE
  | typeof ERROR_CODES.SEARCH_TIMEOUT
  | typeof ERROR_CODES.SEARCH_INVALID_RESPONSE
  | typeof ERROR_CODES.SEARCH_PROVIDER_ERROR;

const SEARCH_ERROR_STATUS: Record<SearchProviderErrorCode, number> = {
  [ERROR_CODES.SEARCH_CONFIGURATION_ERROR]: 500,
  [ERROR_CODES.SEARCH_RATE_LIMIT_EXCEEDED]: 429,
  [ERROR_CODES.SEARCH_PROVIDER_UNAVAILABLE]: 503,
  [ERROR_CODES.SEARCH_TIMEOUT]: 504,
  [ERROR_CODES.SEARCH_INVALID_RESPONSE]: 502,
  [ERROR_CODES.SEARCH_PROVIDER_ERROR]: 502,
};

function searchError(
  code: SearchProviderErrorCode,
  message: string,
  cause?: unknown,
): AppError {
  return new AppError({
    code,
    message,
    statusCode: SEARCH_ERROR_STATUS[code],
    cause,
  });
}

export class TavilySearchProvider implements SearchProvider {
  private readonly fetchImpl: typeof fetch;

  constructor(private readonly options: TavilySearchProviderOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async search({ query, limit }: SearchParams): Promise<SearchResult[]> {
    if (!this.options.apiKey) {
      throw searchError(
        ERROR_CODES.SEARCH_CONFIGURATION_ERROR,
        "Tavily API key is not configured.",
      );
    }

    let response: Response;

    try {
      response = await this.fetchImpl(TAVILY_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.options.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query,
          search_depth: "basic",
          max_results: limit,
          include_answer: false,
          include_raw_content: false,
          include_images: false,
        }),
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError") {
        throw searchError(
          ERROR_CODES.SEARCH_TIMEOUT,
          "Tavily search request timed out.",
          error,
        );
      }

      throw searchError(
        ERROR_CODES.SEARCH_PROVIDER_UNAVAILABLE,
        "Unable to connect to Tavily.",
        error,
      );
    }

    if (response.status === 401 || response.status === 403) {
      throw searchError(
        ERROR_CODES.SEARCH_CONFIGURATION_ERROR,
        "Tavily authentication failed. Check your API key.",
      );
    }

    if (response.status === 429) {
      throw searchError(
        ERROR_CODES.SEARCH_RATE_LIMIT_EXCEEDED,
        "Tavily rate limit exceeded.",
      );
    }

    if (response.status >= 500) {
      throw searchError(
        ERROR_CODES.SEARCH_PROVIDER_UNAVAILABLE,
        "Tavily service is temporarily unavailable.",
      );
    }

    if (!response.ok) {
      throw searchError(
        ERROR_CODES.SEARCH_PROVIDER_ERROR,
        `Tavily search failed with status ${response.status}.`,
      );
    }

    let payload: unknown;

    try {
      payload = await response.json();
    } catch (error) {
      throw searchError(
        ERROR_CODES.SEARCH_INVALID_RESPONSE,
        "Tavily returned invalid JSON.",
        error,
      );
    }

    const parsed = tavilyResponseSchema.safeParse(payload);

    if (!parsed.success) {
      throw searchError(
        ERROR_CODES.SEARCH_INVALID_RESPONSE,
        "Tavily returned an invalid response structure.",
        parsed.error,
      );
    }

    return parsed.data.results.map((result): SearchResult => {
      const parsedUrl = new URL(result.url);

      const publishedAt = result.published_date
        ? new Date(result.published_date)
        : null;

      return {
        title: result.title,
        url: result.url,
        snippet: result.content?.trim() || null,
        domain: parsedUrl.hostname.toLowerCase(),
        publishedAt:
          publishedAt && !Number.isNaN(publishedAt.getTime())
            ? publishedAt
            : null,
      };
    });
  }
}
