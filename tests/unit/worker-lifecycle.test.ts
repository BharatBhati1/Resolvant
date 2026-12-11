import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockLogger } = vi.hoisted(() => ({
  mockLogger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock("@/server/logger", () => ({
  logger: mockLogger,
}));

import { createWorkerLifecycle } from "@/server/worker/lifecycle";

describe("Worker lifecycle", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.exitCode = 0;
  });

  it("should register shutdown handlers", async () => {
    const lifecycle = createWorkerLifecycle();
    const cleanup = vi.fn().mockResolvedValue(undefined);

    lifecycle.registerShutdownHandler(cleanup);

    await lifecycle.shutdown("SIGINT");

    expect(cleanup).toHaveBeenCalledOnce();
  });

  it("should execute cleanup handlers in reverse order", async () => {
    const lifecycle = createWorkerLifecycle();
    const executionOrder: number[] = [];

    lifecycle.registerShutdownHandler(async () => {
      executionOrder.push(1);
    });

    lifecycle.registerShutdownHandler(async () => {
      executionOrder.push(2);
    });

    lifecycle.registerShutdownHandler(async () => {
      executionOrder.push(3);
    });

    await lifecycle.shutdown("SIGTERM");

    expect(executionOrder).toEqual([3, 2, 1]);
  });

  it("should prevent duplicate shutdown execution", async () => {
    const lifecycle = createWorkerLifecycle();
    const cleanup = vi.fn().mockResolvedValue(undefined);

    lifecycle.registerShutdownHandler(cleanup);

    await lifecycle.shutdown("SIGINT");
    await lifecycle.shutdown("SIGTERM");

    expect(cleanup).toHaveBeenCalledOnce();
    expect(mockLogger.warn).toHaveBeenCalledWith(
      { signal: "SIGTERM" },
      "Worker shutdown already in progress",
    );
  });

  it("should continue cleanup when one handler fails", async () => {
    const lifecycle = createWorkerLifecycle();
    const executionOrder: number[] = [];

    lifecycle.registerShutdownHandler(async () => {
      executionOrder.push(1);
    });

    lifecycle.registerShutdownHandler(async () => {
      throw new Error("Cleanup failed");
    });

    lifecycle.registerShutdownHandler(async () => {
      executionOrder.push(3);
    });

    await lifecycle.shutdown("SIGINT");

    expect(executionOrder).toEqual([3, 1]);

    expect(mockLogger.error).toHaveBeenCalledWith(
      { err: expect.any(Error) },
      "Worker resource cleanup failed",
    );
  });

  it("should set process.exitCode when cleanup fails", async () => {
    const lifecycle = createWorkerLifecycle();

    lifecycle.registerShutdownHandler(async () => {
      throw new Error("Database cleanup failed");
    });

    await lifecycle.shutdown("SIGTERM");

    expect(process.exitCode).toBe(1);
    expect(mockLogger.error).toHaveBeenCalledWith(
      "Worker shutdown completed with errors",
    );
  });

  it("should make concurrent shutdown calls await the same operation", async () => {
    const lifecycle = createWorkerLifecycle();

    let resolveCleanup!: () => void;

    const cleanup = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveCleanup = resolve;
        }),
    );

    lifecycle.registerShutdownHandler(cleanup);

    const firstShutdown = lifecycle.shutdown("SIGINT");
    const secondShutdown = lifecycle.shutdown("SIGTERM");

    expect(secondShutdown).toBe(firstShutdown);
    expect(cleanup).toHaveBeenCalledOnce();

    resolveCleanup();

    await Promise.all([firstShutdown, secondShutdown]);
  });

  it("should reject registering handlers after shutdown begins", async () => {
    const lifecycle = createWorkerLifecycle();

    lifecycle.registerShutdownHandler(async () => {});

    const shutdownPromise = lifecycle.shutdown("SIGINT");

    expect(() => lifecycle.registerShutdownHandler(async () => {})).toThrow(
      "Cannot register shutdown handlers after shutdown has started",
    );

    await shutdownPromise;
  });
});
