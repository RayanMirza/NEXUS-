import { postgres } from "../db/postgres.js";
import type { EventInput } from "./event-schema.js";
export async function processEvent(eventId: string): Promise<void> {
  const client = await postgres.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query<{ payload: EventInput["payload"] }>(
      "UPDATE events SET status = 'done' WHERE id = $1 AND status = 'pending' RETURNING payload",
      [eventId],
    );

    const event = result.rows[0];

    if (event == undefined) {
      const existing = await client.query(
        "SELECT id FROM events WHERE id = $1",
        [eventId], // 1. which variable holds the event's id?
      );

      if (existing.rows.length === 0) {
        // 2. how many rows if no such event exists?
        throw new Error(`Event ${eventId} not found`);
      }

      await client.query("COMMIT"); // 3. which word ends a transaction successfully?
      return;
    }

    await client.query(
      "insert into business_effects(event_id,amount,currency) values($1,$2,$3) on conflict(event_id) do nothing",
      [eventId, event.payload.amount, event.payload.currency],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
