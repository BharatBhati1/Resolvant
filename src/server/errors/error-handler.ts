import { ERROR_CODES, type ErrorCode } from "@/lib/errors/error-codes";

import { AppError } from "./app-error";

export interface ApiErrorResponse {
  success: false;
  error: {
    code: ErrorCode;
    message: string;
  };
}

export function handleError(error: unknown): {
  statusCode: number;
  body: ApiErrorResponse;
} {
  if (
    error instanceof AppError &&
    error.isOperational &&
    error.statusCode < 500
  ) {
    return {
      statusCode: error.statusCode,
      body: {
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      },
    };
  }

  return {
    statusCode: 500,
    body: {
      success: false,
      error: {
        code: ERROR_CODES.INTERNAL_SERVER_ERROR,
        message: "An unexpected error occurred.",
      },
    },
  };
}
