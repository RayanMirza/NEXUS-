import type { Server } from "node:http";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { postgres } from "./db/postgres.js";
import { logger } from "./logging/logger.js";
import { redis } from "./redis/client.js";

const app = createApp();

export const startServer = async (): Promise<Server> => {
  await redis.connect();

  return app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, "API started");
  });
};

export const stopServer = async (server: Server): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });

  await redis.quit();
  await postgres.end();
};

const bootServer = async (): Promise<void> => {
  try {
    const server = await startServer();

    const shutdown = (signal: NodeJS.Signals) => {
      logger.info({ signal }, "Shutting down API");

      void stopServer(server)
        .then(() => {
          logger.info({ signal }, "API stopped");
        })
        .catch((error: unknown) => {
          logger.error({ err: error, signal }, "API shutdown failed");
          process.exitCode = 1;
        });
    };

    process.once("SIGINT", () => shutdown("SIGINT"));
    process.once("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error: unknown) {
    logger.fatal({ err: error }, "API failed to start");
    process.exitCode = 1;
  }
};

if (env.NODE_ENV !== "test") {
  void bootServer();
}
