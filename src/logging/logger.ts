import pino from "pino";
import { env } from "../config/env.js";

export const logger = pino({
  base: {
    environment: env.NODE_ENV,
    service: "nexus",
  },
  level: "info",
  redact: {
    paths: ["DATABASE_URL", "REDIS_URL"],
    remove: true,
  },
});
