import pino, { type LoggerOptions } from "pino";

type NodeEnvironment = "development" | "test" | "production";

export function createLoggerOptions(
  nodeEnv: NodeEnvironment = (process.env.NODE_ENV as
    | NodeEnvironment
    | undefined) ?? "development",
): LoggerOptions {
  const isProduction = nodeEnv === "production";
  const isTest = nodeEnv === "test";

  return {
    level: isTest ? "silent" : isProduction ? "info" : "debug",

    redact: {
      paths: [
        "password",
        "*.password",
        "*.*.password",

        "token",
        "*.token",
        "*.*.token",

        "accessToken",
        "*.accessToken",
        "*.*.accessToken",

        "access_token",
        "*.access_token",

        "refreshToken",
        "*.refreshToken",
        "*.refresh_token",

        "apiKey",
        "*.apiKey",
        "*.api_key",

        "secret",
        "*.secret",
        "*.*.secret",

        "clientSecret",
        "*.clientSecret",
        "*.client_secret",

        "authorization",
        "*.authorization",
        "req.headers.authorization",
        "req.headers.cookie",
        "req.headers.set-cookie",
        "headers.authorization",
        "headers.cookie",
        "headers.set-cookie",

        "DATABASE_URL",
        "*.DATABASE_URL",
        "REDIS_URL",
        "*.REDIS_URL",
      ],
      censor: "[REDACTED]",
    },

    timestamp: pino.stdTimeFunctions.isoTime,

    ...(nodeEnv === "development"
      ? {
          transport: {
            target: "pino-pretty",
            options: {
              colorize: true,
              translateTime: "SYS:standard",
              ignore: "pid,hostname",
            },
          },
        }
      : {}),

    serializers: {
      err: pino.stdSerializers.err,
    },
  };
}

export const loggerOptions = createLoggerOptions();

export const logger = pino(loggerOptions);
