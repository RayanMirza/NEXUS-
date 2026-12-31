import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { redis } from "../src/redis/client.js";
import { ensureGroup } from "../src/worker/payment-worker.js";

beforeAll(async () => {
  await redis.connect();
});

afterAll(async () => {
  await redis.quit();
});

describe("ensureGroup", () => {
  // Proves: starting the worker twice does not fail or create a second team.
  it("can be called twice", async () => {
    // Prepare
    const stream = `test-${randomUUID()}`;

    // Run
    await ensureGroup(stream, "workers");
    await ensureGroup(stream, "workers");

    // Check
    const groups = await redis.xInfoGroups(stream);
    expect(groups).toHaveLength(1);

    // Clean up
    await redis.del(stream);
  });
});
