import { describe, expect, it } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError, handleError } from "@/server/errors";

describe("handleError", () => {
  it("should correctly handle application errors", () => {
    const error = new AppError({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: "Resource not found",
      statusCode: 404,
    });

    const result = handleError(error);

    expect(result.statusCode).toBe(404);
    expect(result.body).toEqual({
      success: false,
      error: {
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: "Resource not found",
      },
    });
  });

  it("should safely handle unexpected errors", () => {
    const error = new Error("Database password authentication failed");

    const result = handleError(error);

    expect(result.statusCode).toBe(500);
    expect(result.body).toEqual({
      success: false,
      error: {
        code: ERROR_CODES.INTERNAL_SERVER_ERROR,
        message: "An unexpected error occurred.",
      },
    });

    expect(JSON.stringify(result.body)).not.toContain("password");
  });

  it("should safely handle non-Error values", () => {
    const result = handleError("Sensitive internal information");

    expect(result.statusCode).toBe(500);
    expect(result.body.error.code).toBe(ERROR_CODES.INTERNAL_SERVER_ERROR);

    expect(JSON.stringify(result.body)).not.toContain(
      "Sensitive internal information",
    );
  });

  it("should not expose stack traces or internal causes", () => {
    const originalError = new Error("Sensitive database details");

    const error = new AppError({
      code: ERROR_CODES.INTERNAL_SERVER_ERROR,
      message: "Internal error",
      statusCode: 500,
      cause: originalError,
    });

    const result = handleError(error);
    const response = JSON.stringify(result.body);

    expect(response).not.toContain("stack");
    expect(response).not.toContain("Sensitive database details");
  });

  it("should hide messages from non-operational errors", () => {
    const error = new AppError({
      code: ERROR_CODES.FORBIDDEN,
      message: "Sensitive internal authorization details",
      statusCode: 403,
      isOperational: false,
    });

    const result = handleError(error);

    expect(result.statusCode).toBe(500);
    expect(result.body.error.code).toBe(ERROR_CODES.INTERNAL_SERVER_ERROR);
    expect(result.body.error.message).toBe("An unexpected error occurred.");
    expect(JSON.stringify(result.body)).not.toContain(
      "Sensitive internal authorization details",
    );
  });

  it("should expose messages from operational AI provider errors", () => {
    const error = new AppError({
      code: ERROR_CODES.AI_TIMEOUT,
      message: "Upstream AI provider did not respond within 30s",
      statusCode: 504,
    });

    const result = handleError(error);

    expect(result.statusCode).toBe(504);
    expect(result.body.error.code).toBe(ERROR_CODES.AI_TIMEOUT);
    expect(result.body.error.message).toBe(
      "Upstream AI provider did not respond within 30s",
    );
  });

  it("should hide messages from non-operational server errors", () => {
    const error = new AppError({
      code: ERROR_CODES.INTERNAL_SERVER_ERROR,
      message: "Database credentials were rejected",
      statusCode: 500,
      isOperational: false,
    });

    const result = handleError(error);

    expect(result.statusCode).toBe(500);
    expect(result.body.error.message).toBe("An unexpected error occurred.");
    expect(JSON.stringify(result.body)).not.toContain("Database credentials");
  });
});
