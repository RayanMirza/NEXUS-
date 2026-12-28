import { postgres } from "../db/postgres.js";
import type { EventInput } from "./event-schema.js";
export async function processEvent(eventId: string): Promise<void> {
  const client = await postgres.connect();
  try {
    await client.query("BEGIN");
    //
    const result = await client.query<{ payload: EventInput["payload"] }>(
      "SELECT payload from events where id=$1",
      [eventId],
    );

    const event = result.rows[0];
    if (event == undefined) {
      throw new Error(`Event ${eventId}not found`);
    }
    await client.query(
      "insert into business_effects(event_id,amount,currency) values($1,$2,$3) on conflict(event_id) do nothing",
      [eventId, event.payload.amount, event.payload.currency],
    );

    await client.query("update events set status='done' where id=$1", [
      eventId,
    ]);
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
