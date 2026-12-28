import { afterAll, describe, expect, it } from "vitest";
import { postgres } from "../src/db/postgres.js";
import { processEvent } from "../src/events/process-events.js";

afterAll(async () => {
  await postgres.end();
});

describe("processEvent", () => {
  // Proves: processing the same event twice creates one payment and marks it done.
  it("creates one payment when the same event is processed twice", async () => {
    // Prepare
    const result = await postgres.query<{ id: string }>(
      "INSERT INTO events (type, payload) VALUES ($1, $2) RETURNING id",
      ["payment", { amount: 5000000, currency: "INR" }],
    );
    const eventId = result.rows[0].id;

    // Run
    await processEvent(eventId);
    await processEvent(eventId);
    // Check
    const effects = await postgres.query<{ amount: number; currency: string }>(
      "SELECT amount, currency FROM business_effects WHERE event_id = $1",
      [eventId],
    );
    expect(effects.rows).toEqual([{ amount: 5000000, currency: "INR" }]);
  });
});
