import { successResponse, errorResponse } from "@/server/http";

export function GET(): Response {
  try {
    return successResponse({
      status: "healthy",
      service: "relevant-api",
    });
  } catch (error) {
    return errorResponse(error);
  }
}
