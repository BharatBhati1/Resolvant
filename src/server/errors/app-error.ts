import type { ErrorCode } from "@/lib/errors/error-codes";
import { ERROR_STATUS } from "@/lib/errors/error-status";

export interface AppErrorOptions {
  code: ErrorCode;
  message: string;
  statusCode: number;
  isOperational?: boolean;
  cause?: unknown;
}

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(options: AppErrorOptions) {
    super(options.message, {
      cause: options.cause,
    });

    if (options.statusCode !== ERROR_STATUS[options.code]) {
      throw new RangeError(
        `Invalid HTTP status ${options.statusCode} for error code ${options.code}`,
      );
    }

    if (!options.message.trim()) {
      throw new TypeError("AppError message cannot be empty");
    }

    this.name = "AppError";
    this.code = options.code;
    this.statusCode = options.statusCode;
    this.isOperational = options.isOperational ?? true;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}
