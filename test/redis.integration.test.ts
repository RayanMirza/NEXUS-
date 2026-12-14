import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { redis } from "../src/redis/client.js";

beforeAll(async () => {
  await redis.connect();
});

afterAll(async () => {
  await redis.quit();
});

describe("Redis", () => {
  it("responds to PING", async () => {
    await expect(redis.ping()).resolves.toBe("PONG");
  });
});
