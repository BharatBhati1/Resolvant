import { env } from "@/server/config/env";
import { logger } from "@/server/logger";
import { createWorkerLifecycle } from "./lifecycle";

const lifecycle = createWorkerLifecycle();

const heartbeat = setInterval(() => {
  logger.debug("Worker heartbeat");
}, 30_000);

lifecycle.registerShutdownHandler(async () => {
  clearInterval(heartbeat);
  logger.info("Worker heartbeat stopped");
});

process.once("SIGINT", () => {
  void lifecycle.shutdown("SIGINT");
});

process.once("SIGTERM", () => {
  void lifecycle.shutdown("SIGTERM");
});

process.on("uncaughtException", (error) => {
  logger.fatal({ err: error }, "Uncaught worker exception");
  process.exitCode = 1;

  void lifecycle.shutdown("uncaughtException").finally(() => {
    process.exit(1);
  });
});

process.on("unhandledRejection", (reason) => {
  logger.fatal({ err: reason }, "Unhandled worker rejection");
  process.exitCode = 1;

  void lifecycle.shutdown("unhandledRejection").finally(() => {
    process.exit(1);
  });
});

logger.info(
  {
    environment: env.NODE_ENV,
    process: "worker",
  },
  "Relevant worker initialized",
);
