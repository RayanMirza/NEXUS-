import { createClient } from "redis";
import { env } from "../config/env.js";
import { logger } from "../logging/logger.js";

export const redis = createClient({
  url: env.REDIS_URL,
  socket: {
    reconnectStrategy: false,
  },
});

redis.on("error", (error) => {
  logger.error({ err: error }, "Redis client error");
});
