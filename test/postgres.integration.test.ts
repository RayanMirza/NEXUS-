import { afterAll, describe, expect, it } from "vitest";
import { postgres } from "../src/db/postgres.js";

afterAll(async () => {
  await postgres.end();
});

describe("PostgreSQL connection", () => {
  it("runs a read-only readiness query", async () => {
    const result = await postgres.query<{ ready: number }>(
      "SELECT 1 AS ready",
    );

    expect(result.rows).toEqual([{ ready: 1 }]);
  });
});
