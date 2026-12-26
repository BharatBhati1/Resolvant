import { ERROR_CODES } from "@/lib/errors/error-codes";

import { AppError } from "@/server/errors/app-error";

export interface SearchErrorOptions {
  provider?: string;
  cause?: unknown;
  retryAfterMs?: number;
}

export class SearchAppError extends AppError {
  readonly provider?: string;
  readonly retryAfterMs?: number;

  constructor(
    options: SearchErrorOptions & {
      code:
        | typeof ERROR_CODES.SEARCH_PROVIDER_ERROR
        | typeof ERROR_CODES.SEARCH_PROVIDER_UNAVAILABLE
        | typeof ERROR_CODES.SEARCH_RATE_LIMIT_EXCEEDED
        | typeof ERROR_CODES.SEARCH_TIMEOUT
        | typeof ERROR_CODES.SEARCH_INVALID_RESPONSE
        | typeof ERROR_CODES.SEARCH_CONFIGURATION_ERROR;
      message: string;
    },
  ) {
    super({
      code: options.code,
      message: options.message,
      statusCode: {
        [ERROR_CODES.SEARCH_PROVIDER_ERROR]: 502,
        [ERROR_CODES.SEARCH_PROVIDER_UNAVAILABLE]: 503,
        [ERROR_CODES.SEARCH_RATE_LIMIT_EXCEEDED]: 429,
        [ERROR_CODES.SEARCH_TIMEOUT]: 504,
        [ERROR_CODES.SEARCH_INVALID_RESPONSE]: 502,
        [ERROR_CODES.SEARCH_CONFIGURATION_ERROR]: 500,
      }[options.code],
      cause: options.cause,
    });

    this.name = "SearchAppError";
    this.provider = options.provider;
    this.retryAfterMs = options.retryAfterMs;
  }
}

export const searchErrors = {
  providerError(options: SearchErrorOptions = {}) {
    return new SearchAppError({
      ...options,
      code: ERROR_CODES.SEARCH_PROVIDER_ERROR,
      message: "Search provider request failed.",
    });
  },

  providerUnavailable(options: SearchErrorOptions = {}) {
    return new SearchAppError({
      ...options,
      code: ERROR_CODES.SEARCH_PROVIDER_UNAVAILABLE,
      message: "Search provider is temporarily unavailable.",
    });
  },

  rateLimited(options: SearchErrorOptions = {}) {
    return new SearchAppError({
      ...options,
      code: ERROR_CODES.SEARCH_RATE_LIMIT_EXCEEDED,
      message: "Search provider rate limit exceeded.",
    });
  },

  timeout(options: SearchErrorOptions = {}) {
    return new SearchAppError({
      ...options,
      code: ERROR_CODES.SEARCH_TIMEOUT,
      message: "Search provider request timed out.",
    });
  },

  invalidResponse(options: SearchErrorOptions = {}) {
    return new SearchAppError({
      ...options,
      code: ERROR_CODES.SEARCH_INVALID_RESPONSE,
      message: "Search provider returned an invalid response.",
    });
  },

  configuration(options: SearchErrorOptions = {}) {
    return new SearchAppError({
      ...options,
      code: ERROR_CODES.SEARCH_CONFIGURATION_ERROR,
      message: "Search provider configuration is invalid.",
    });
  },
};

///////////////////////////

export function normalizeSearchProviderError(
  error: unknown,
  provider: string,
): SearchAppError {
  if (error instanceof SearchAppError) {
    return error;
  }

  const status =
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number"
      ? error.status
      : undefined;

  const options: SearchErrorOptions = {
    provider,
    cause: error,
  };

  if (status === 401 || status === 403) {
    return searchErrors.providerError(options);
  }

  if (status === 429) {
    return searchErrors.rateLimited(options);
  }

  if (status === 408 || status === 504) {
    return searchErrors.timeout(options);
  }

  if (status !== undefined && status >= 500 && status <= 599) {
    return searchErrors.providerUnavailable(options);
  }

  if (
    error instanceof Error &&
    (error.name === "AbortError" || error.name === "TimeoutError")
  ) {
    return searchErrors.timeout(options);
  }

  return searchErrors.providerError(options);
}
