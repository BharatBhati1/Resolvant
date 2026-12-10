import { handleError, type ApiErrorResponse } from "@/server/errors";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export function successResponse<T>(data: T, statusCode = 200): Response {
  return Response.json(
    {
      success: true,
      data,
    } satisfies ApiSuccessResponse<T>,
    {
      status: statusCode,
    },
  );
}

export function errorResponse(error: unknown): Response {
  const result = handleError(error);

  return Response.json(result.body satisfies ApiErrorResponse, {
    status: result.statusCode,
  });
}
