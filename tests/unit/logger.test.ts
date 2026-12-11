import { describe, expect, it } from "vitest";
import { Writable } from "node:stream";
import pino from "pino";

import { logger, loggerOptions, createLoggerOptions } from "@/server/logger";

describe("Centralized logger", () => {
  it("should export a Pino logger", () => {
    expect(logger).toBeDefined();
    expect(typeof logger.info).toBe("function");
    expect(typeof logger.error).toBe("function");
    expect(typeof logger.warn).toBe("function");
    expect(typeof logger.debug).toBe("function");
  });

  it("should use the expected test log level", () => {
    expect(logger.level).toBe("silent");
  });

  it("should redact sensitive fields using application configuration", () => {
    const output: string[] = [];

    const destination = new Writable({
      write(chunk, _encoding, callback) {
        output.push(chunk.toString());
        callback();
      },
    });

    const testLogger = pino(
      {
        ...loggerOptions,
        level: "info",
        transport: undefined,
      },
      destination,
    );

    testLogger.info(
      {
        password: "secret-password",
        credentials: {
          token: "secret-token",
          apiKey: "secret-api-key",
          secret: "secret-value",
        },
        headers: {
          authorization: "Bearer secret-auth",
          cookie: "secret-cookie",
        },
      },
      "Security verification",
    );

    const logged = output.join("");

    for (const secret of [
      "secret-password",
      "secret-token",
      "secret-api-key",
      "secret-value",
      "secret-auth",
      "secret-cookie",
    ]) {
      expect(logged).not.toContain(secret);
    }

    expect(logged).toContain("[REDACTED]");

    destination.end();
  });

  it("should serialize error objects", () => {
    const output: string[] = [];

    const destination = new Writable({
      write(chunk, _encoding, callback) {
        output.push(chunk.toString());
        callback();
      },
    });

    const testLogger = pino(
      {
        ...loggerOptions,
        level: "error",
        transport: undefined,
      },
      destination,
    );

    testLogger.error({ err: new Error("Test failure") }, "Operation failed");

    const logged = JSON.parse(output[0]);

    expect(logged.err).toMatchObject({
      type: "Error",
      message: "Test failure",
    });

    destination.end();
  });

  it("should configure development logging correctly", () => {
    const options = createLoggerOptions("development");

    expect(options.level).toBe("debug");
    expect(options.transport).toBeDefined();
  });

  it("should configure production logging correctly", () => {
    const options = createLoggerOptions("production");

    expect(options.level).toBe("info");
    expect(options.transport).toBeUndefined();
  });

  it("should disable logging in test environment", () => {
    const options = createLoggerOptions("test");

    expect(options.level).toBe("silent");
  });

  it("should not configure pretty transport in test environment", () => {
    const options = createLoggerOptions("test");

    expect(options.level).toBe("silent");
    expect(options.transport).toBeUndefined();
  });

  it("should include contextual metadata in child logger output", () => {
    const output: string[] = [];

    const destination = new Writable({
      write(chunk, _encoding, callback) {
        output.push(chunk.toString());
        callback();
      },
    });

    const testLogger = pino(
      {
        level: "info",
        transport: undefined,
      },
      destination,
    );

    const childLogger = testLogger.child({
      module: "research",
      operation: "source-extraction",
    });

    childLogger.info("Research operation started");

    const logged = JSON.parse(output[0]);

    expect(logged.module).toBe("research");
    expect(logged.operation).toBe("source-extraction");
    expect(logged.msg).toBe("Research operation started");

    destination.end();
  });

  it("should configure timestamps and redaction", () => {
    const options = createLoggerOptions("production");

    expect(options.timestamp).toBeDefined();
    expect(options.redact).toBeDefined();

    if (
      options.redact &&
      !Array.isArray(options.redact) &&
      typeof options.redact === "object"
    ) {
      expect(options.redact.censor).toBe("[REDACTED]");
      expect(options.redact.paths).toContain("password");
      expect(options.redact.paths).toContain("*.token");
    } else {
      throw new Error("Expected Pino redact options object");
    }
  });

  it("should produce production JSON and redact nested sensitive fields", () => {
    const output: string[] = [];

    const destination = new Writable({
      write(chunk, _encoding, callback) {
        output.push(chunk.toString());
        callback();
      },
    });

    const productionLogger = pino(
      createLoggerOptions("production"),
      destination,
    );

    productionLogger.info(
      {
        user: {
          password: "hidden-password",
          accessToken: "hidden-access-token",
        },
        credentials: {
          apiKey: "hidden-api-key",
          secret: "hidden-secret",
        },
        headers: {
          authorization: "Bearer hidden-authorization",
        },
      },
      "Production logging verification",
    );

    const logged = output.join("");
    const parsed = JSON.parse(logged);

    expect(parsed.level).toBe(30);
    expect(parsed.msg).toBe("Production logging verification");
    expect(logged).not.toContain("hidden-password");
    expect(logged).not.toContain("hidden-access-token");
    expect(logged).not.toContain("hidden-api-key");
    expect(logged).not.toContain("hidden-secret");
    expect(logged).not.toContain("hidden-authorization");
    expect(logged).toContain("[REDACTED]");

    destination.end();
  });
});
