import { logger } from "@/server/logger";

type ShutdownHandler = () => Promise<void>;

export function createWorkerLifecycle() {
  const shutdownHandlers: ShutdownHandler[] = [];

  let shutdownPromise: Promise<void> | null = null;

  function registerShutdownHandler(handler: ShutdownHandler) {
    if (shutdownPromise) {
      throw new Error(
        "Cannot register shutdown handlers after shutdown has started",
      );
    }

    shutdownHandlers.push(handler);
  }

  function shutdown(signal: string): Promise<void> {
    if (shutdownPromise) {
      logger.warn({ signal }, "Worker shutdown already in progress");
      return shutdownPromise;
    }

    shutdownPromise = performShutdown(signal);

    return shutdownPromise;
  }

  async function performShutdown(signal: string): Promise<void> {
    logger.info({ signal }, "Worker shutdown initiated");

    let shutdownFailed = false;

    for (const handler of shutdownHandlers.reverse()) {
      try {
        await handler();
      } catch (error) {
        shutdownFailed = true;

        logger.error({ err: error }, "Worker resource cleanup failed");
      }
    }

    if (shutdownFailed) {
      process.exitCode = 1;
      logger.error("Worker shutdown completed with errors");
      return;
    }

    logger.info("Worker shutdown completed successfully");
  }

  return {
    registerShutdownHandler,
    shutdown,
  };
}
