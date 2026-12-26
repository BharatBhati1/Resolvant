import { ERROR_CODES } from "@/lib/errors/error-codes";

import { AppError } from "@/server/errors/app-error";

import {
  normalizeSearchProviderError,
  searchErrors,
} from "./errors/search.errors";

import { searchResultsSchema } from "./search-result.schema";
import { searchParamsSchema } from "./search.schema";

import type { SearchResult } from "./search-result.schema";
import type { SearchProvider } from "./types/search-provider";

export class SearchService {
  constructor(private readonly provider: SearchProvider) {}

  async search(params: unknown): Promise<SearchResult[]> {
    // 1. Validate incoming search parameters.
    const validatedParams = searchParamsSchema.safeParse(params);

    if (!validatedParams.success) {
      throw new AppError({
        code: ERROR_CODES.VALIDATION_ERROR,
        message: "Invalid search parameters.",
        statusCode: 400,
        cause: validatedParams.error,
      });
    }

    // 2. Invoke the configured provider.
    let rawResults: unknown;

    try {
      rawResults = await this.provider.search(validatedParams.data);
    } catch (error) {
      // Preserve application errors instead of wrapping them.
      if (error instanceof AppError) {
        throw error;
      }

      throw normalizeSearchProviderError(error, this.provider.name);
    }

    // 3. Validate the provider's response.
    const parsedResults = searchResultsSchema.safeParse(rawResults);

    if (!parsedResults.success) {
      throw searchErrors.invalidResponse({
        provider: this.provider.name,
        cause: parsedResults.error,
      });
    }

    // 4. Enforce the requested result limit.
    if (parsedResults.data.length > validatedParams.data.limit) {
      throw searchErrors.invalidResponse({
        provider: this.provider.name,
        cause: new Error("Provider returned more results than requested."),
      });
    }

    // 5. Return normalized results.
    return parsedResults.data;
  }
}
