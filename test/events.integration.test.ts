import { afterAll, describe, expect, it } from "vitest";
import { postgres } from "../src/db/postgres.js";

afterAll(async () => {
  await postgres.end();
});

describe("events table", () => {
  it("fills in id and created_at by default", async () => {
    const result = await postgres.query<{ id: string; created_at: Date }>(
      "INSERT INTO events (type, payload) VALUES ($1, $2) RETURNING id, created_at",
      ["payment", { amount: 5000000, currency: "INR" }],
    );

    expect(result.rows).toHaveLength(1);
    const row = result.rows[0];
    try {
      expect(row.id).toMatch(/^[0-9a-f-]{36}$/);
      expect(row.created_at).toBeInstanceOf(Date);
    } finally {
      await postgres.query("DELETE FROM events WHERE id = $1", [row.id]);
    }
  });
});
