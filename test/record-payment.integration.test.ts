import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { postgres } from "../src/db/postgres.js";
import { recordPayment } from "../src/events/record-payment.js";

afterAll(async () => {
  await postgres.end();
});

describe("recordPayment", () => {
  // Proves: a new key saves the payment once and reports "created".
  it("creates one payment for a new key", async () => {
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    } as const;
    const key = randomUUID();

    const result = await recordPayment(payment, key);

    expect(result.kind).toBe("created");
    if (result.kind !== "created") throw new Error("expected created");

    const effects = await postgres.query<{ amount: number; currency: string }>(
      "SELECT amount, currency FROM business_effects WHERE event_id = $1",
      [result.eventId],
    );
    expect(effects.rows).toHaveLength(1);
    expect(effects.rows[0]).toEqual({ amount: 5000000, currency: "INR" });
  });

  // Proves: a retry with the same key and payment returns the first event and adds no second payment.
  it("replays the first event for the same key and same payment", async () => {
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    } as const;
    const key = randomUUID();
    const first = await recordPayment(payment, key);
    const second = await recordPayment(payment, key);

    expect(second.kind).toBe("replayed");
    if (first.kind !== "created") throw new Error("expected created");
    if (second.kind !== "replayed") throw new Error("expected replayed");
    expect(second.eventId).toBe(first.eventId);

    const effects = await postgres.query(
      "SELECT id FROM business_effects WHERE event_id = $1",
      [first.eventId],
    );
    expect(effects.rows).toHaveLength(1);
  });

  // Proves: reusing a key with a different amount is refused and saves nothing new.
  it("returns conflict for the same key and a different payment", async () => {
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    } as const;
    const changedPayment = {
      type: "payment",
      payload: { amount: 9000000, currency: "INR" },
    } as const;
    const key = randomUUID();

    const first = await recordPayment(payment, key);

    // Count every payment, so a payment saved under a new event is also noticed.
    const before = await postgres.query<{ count: string }>(
      "SELECT count(*) AS count FROM business_effects",
    );
    const second = await recordPayment(changedPayment, key);
    const after = await postgres.query<{ count: string }>(
      "SELECT count(*) AS count FROM business_effects",
    );

    expect(second.kind).toBe("conflict");
    expect(after.rows[0].count).toBe(before.rows[0].count);
    if (first.kind !== "created") throw new Error("expected created");

    const effects = await postgres.query<{ amount: number }>(
      "SELECT amount FROM business_effects WHERE event_id = $1",
      [first.eventId],
    );
    expect(effects.rows).toEqual([{ amount: 5000000 }]);

    const keys = await postgres.query<{ request_hash: string }>(
      "SELECT request_hash FROM idempotency_records WHERE key = $1",
      [key],
    );
    expect(keys.rows).toHaveLength(1);
  });
});
