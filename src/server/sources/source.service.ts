import "server-only";

import { z } from "zod";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors/app-error";

import type { SearchService } from "@/server/search/search.service";
import type { SourceRepository } from "./source.repository";
import type { SearchResult } from "@/server/search/search-result.schema";

const discoverSourcesSchema = z.strictObject({
  researchProjectId: z.string().uuid(),

  queries: z.array(z.string().trim().min(1).max(1000)).min(1).max(50),

  resultsPerQuery: z.number().int().min(1).max(20).default(5),
});

export type DiscoverSourcesInput = z.input<typeof discoverSourcesSchema>;

export interface SourceDiscoveryFailure {
  query: string;
  message: string;
}

export interface SourceDiscoveryResult {
  queriesExecuted: number;
  failedQueries: SourceDiscoveryFailure[];
  resultsFound: number;
  uniqueResults: number;
  invalidResults: number;
  sourcesCreated: number;
  duplicatesSkipped: number;
}

export interface SourceServiceOptions {
  maxConcurrentQueries?: number;
}

type QueryExecution =
  | {
      query: string;
      results: SearchResult[];
      error: null;
    }
  | {
      query: string;
      results: [];
      error: SourceDiscoveryFailure;
    };

function canonicalizeUrl(value: string): string | null {
  try {
    const url = new URL(value);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    if (url.username || url.password) {
      return null;
    }

    // Fragments do not identify separate server resources.
    url.hash = "";

    return url.toString();
  } catch {
    return null;
  }
}

function getSafeErrorMessage(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }

  return "The search query could not be completed.";
}

export class SourceService {
  private readonly maxConcurrentQueries: number;

  constructor(
    private readonly searchService: Pick<SearchService, "search">,
    private readonly sourceRepository: Pick<SourceRepository, "create">,
    options: SourceServiceOptions = {},
  ) {
    this.maxConcurrentQueries = options.maxConcurrentQueries ?? 3;

    if (
      !Number.isInteger(this.maxConcurrentQueries) ||
      this.maxConcurrentQueries < 1 ||
      this.maxConcurrentQueries > 10
    ) {
      throw new RangeError(
        "maxConcurrentQueries must be an integer between 1 and 10.",
      );
    }
  }

  async discoverSources(
    input: DiscoverSourcesInput,
  ): Promise<SourceDiscoveryResult> {
    const parsed = discoverSourcesSchema.safeParse(input);

    if (!parsed.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: "Invalid source discovery input.",
        statusCode: 400,
        cause: parsed.error,
      });
    }

    const validatedInput = parsed.data;

    const { researchProjectId, queries, resultsPerQuery } = validatedInput;

    const uniqueQueries = [...new Set(queries)];

    const searchResults = await this.executeQueries(
      uniqueQueries,
      resultsPerQuery,
    );

    const failedQueries: SourceDiscoveryFailure[] = [];
    const successfulResults: SearchResult[] = [];

    let queriesExecuted = 0;

    for (const result of searchResults) {
      if (result.error) {
        failedQueries.push(result.error);
        continue;
      }

      queriesExecuted++;
      successfulResults.push(...result.results);
    }

    if (queriesExecuted === 0) {
      throw new AppError({
        code: ERROR_CODES.EXTERNAL_SERVICE_ERROR,
        message: "All search queries failed.",
        statusCode: 502,
        cause: failedQueries,
      });
    }

    const resultsFound = successfulResults.length;

    const uniqueResults = new Map<string, (typeof successfulResults)[number]>();

    let invalidResults = 0;

    for (const result of successfulResults) {
      const canonicalUrl = canonicalizeUrl(result.url);

      if (!canonicalUrl) {
        invalidResults++;
        continue;
      }

      if (!uniqueResults.has(canonicalUrl)) {
        uniqueResults.set(canonicalUrl, result);
      }
    }

    let sourcesCreated = 0;
    let duplicatesSkipped = 0;

    try {
      for (const [canonicalUrl, result] of uniqueResults) {
        const source = await this.sourceRepository.create({
          researchProjectId,
          url: result.url,
          canonicalUrl,
          title: result.title,
          domain: new URL(canonicalUrl).hostname,
          description: result.description,
          publishedAt: result.publishedAt,
          provider: result.provider,
        });

        if (source) {
          sourcesCreated++;
        } else {
          duplicatesSkipped++;
        }
      }
    } catch (error) {
      throw new AppError({
        code: ERROR_CODES.INTERNAL_SERVER_ERROR,
        message: "Failed to persist discovered sources.",
        statusCode: 500,
        cause: error,
      });
    }

    return {
      queriesExecuted,
      failedQueries,
      resultsFound,
      uniqueResults: uniqueResults.size,
      invalidResults,
      sourcesCreated,
      duplicatesSkipped,
    };
  }

  private async executeQueries(
    queries: string[],
    limit: number,
  ): Promise<QueryExecution[]> {
    const results: Array<QueryExecution | undefined> = new Array(
      queries.length,
    );

    let nextIndex = 0;

    const workers = Array.from(
      {
        length: Math.min(this.maxConcurrentQueries, queries.length),
      },
      async () => {
        while (true) {
          const index = nextIndex++;

          if (index >= queries.length) {
            return;
          }

          const query = queries[index];

          if (!query) {
            continue;
          }

          try {
            const searchResults = await this.searchService.search({
              query,
              limit,
            });

            results[index] = {
              query,
              results: searchResults,
              error: null,
            };
          } catch (error) {
            results[index] = {
              query,
              results: [],
              error: {
                query,
                message: getSafeErrorMessage(error),
              },
            };
          }
        }
      },
    );

    await Promise.all(workers);

    return results.filter(
      (result): result is QueryExecution => result !== undefined,
    );
  }
}
