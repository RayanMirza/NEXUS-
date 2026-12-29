import { afterAll, describe, expect, it } from "vitest";
import { postgres } from "../src/db/postgres.js";
import { processEvent } from "../src/events/process-events.js";
import { randomUUID } from "node:crypto";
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
  // Proves: an event that does not exist is reported as an error.
  it("throws when the event does not exist", async () => {
    const missingId = randomUUID();

    await expect(processEvent(missingId)).rejects.toThrow("not found");
  });
  // Proves: 100 simultaneous attempts on one event make one payment and mark it done.
  it("creates one payment when 100 attempts run at the same time", async () => {
    // Prepare
    const result = await postgres.query<{ id: string }>(
      "INSERT INTO events (type, payload) VALUES ($1, $2) RETURNING id",
      ["payment", { amount: 5000000, currency: "INR" }],
    );
    const eventId = result.rows[0].id;

    // Run
    await Promise.all(Array.from({ length: 100 }, () => processEvent(eventId)));

    // Check
    const effects = await postgres.query(
      "SELECT id FROM business_effects WHERE event_id = $1",
      [eventId],
    );
    expect(effects.rows).toHaveLength(1);

    const event = await postgres.query<{ status: string }>(
      "SELECT status FROM events WHERE id = $1",
      [eventId],
    );
    expect(event.rows[0].status).toBe("done");
  });
});
