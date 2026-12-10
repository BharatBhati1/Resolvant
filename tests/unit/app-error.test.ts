import { describe, expect, it } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors";

describe("AppError", () => {
  it("should create an application error correctly", () => {
    const error = new AppError({
      code: ERROR_CODES.RESOURCE_NOT_FOUND,
      message: "Resource not found",
      statusCode: 404,
    });

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(AppError);
    expect(error.name).toBe("AppError");
    expect(error.code).toBe(ERROR_CODES.RESOURCE_NOT_FOUND);
    expect(error.statusCode).toBe(404);
    expect(error.isOperational).toBe(true);
  });

  it("should preserve the original error cause", () => {
    const originalError = new Error("Original failure");

    const error = new AppError({
      code: ERROR_CODES.INTERNAL_SERVER_ERROR,
      message: "Internal error",
      statusCode: 500,
      cause: originalError,
    });

    expect(error.cause).toBe(originalError);
  });

  it("should reject invalid HTTP status codes", () => {
    expect(() => {
      new AppError({
        code: ERROR_CODES.INTERNAL_SERVER_ERROR,
        message: "Invalid status",
        statusCode: 999,
      });
    }).toThrow(RangeError);
  });

  it("should reject empty messages", () => {
    expect(() => {
      new AppError({
        code: ERROR_CODES.INTERNAL_SERVER_ERROR,
        message: "   ",
        statusCode: 500,
      });
    }).toThrow(TypeError);
  });

  it("should reject an incorrect status for an error code", () => {
    expect(() => {
      new AppError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: "Resource not found",
        statusCode: 500,
      });
    }).toThrow(RangeError);
  });

  it("should accept the correct status for each error category", () => {
    const error = new AppError({
      code: ERROR_CODES.VALIDATION_ERROR,
      message: "Invalid input",
      statusCode: 400,
    });

    expect(error.statusCode).toBe(400);
  });
});
