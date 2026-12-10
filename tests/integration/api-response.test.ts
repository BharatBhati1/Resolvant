import { describe, expect, it } from "vitest";

import { ERROR_CODES } from "@/lib/errors/error-codes";
import { AppError } from "@/server/errors";
import { errorResponse, successResponse } from "@/server/http";

describe("API response helpers", () => {
  describe("successResponse", () => {
    it("should return a successful JSON response", async () => {
      const response = successResponse({
        message: "Success",
      });

      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain(
        "application/json",
      );

      await expect(response.json()).resolves.toEqual({
        success: true,
        data: {
          message: "Success",
        },
      });
    });

    it("should support custom HTTP status codes", async () => {
      const response = successResponse({ id: "123" }, 201);

      expect(response.status).toBe(201);

      await expect(response.json()).resolves.toEqual({
        success: true,
        data: {
          id: "123",
        },
      });
    });
  });

  describe("errorResponse", () => {
    it("should return an operational application error", async () => {
      const error = new AppError({
        code: ERROR_CODES.RESOURCE_NOT_FOUND,
        message: "Resource not found",
        statusCode: 404,
      });

      const response = errorResponse(error);

      expect(response.status).toBe(404);

      await expect(response.json()).resolves.toEqual({
        success: false,
        error: {
          code: ERROR_CODES.RESOURCE_NOT_FOUND,
          message: "Resource not found",
        },
      });
    });

    it("should hide unexpected internal errors", async () => {
      const error = new Error("Database password authentication failed");

      const response = errorResponse(error);
      const body = await response.json();

      expect(response.status).toBe(500);
      expect(body.success).toBe(false);
      expect(body.error.code).toBe(ERROR_CODES.INTERNAL_SERVER_ERROR);
      expect(body.error.message).toBe("An unexpected error occurred.");

      expect(JSON.stringify(body)).not.toContain("password");
    });

    it("should return JSON for error responses", () => {
      const response = errorResponse(new Error("Unexpected failure"));

      expect(response.headers.get("content-type")).toContain(
        "application/json",
      );
    });
  });
});
