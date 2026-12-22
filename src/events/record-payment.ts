import { postgres } from "../db/postgres.js";
import { hashRequest } from "./request-hash.js";
import type { EventInput } from "./event-schema.js";

export type RecordPaymentResult =
  | { kind: "created"; eventId: string }
  | { kind: "replayed"; eventId: string }
  | { kind: "conflict" };

export async function recordPayment(
  request: EventInput,
  key: string,
): Promise<RecordPaymentResult> {
  const requestHash = hashRequest(request);
  const client = await postgres.connect();

  try {
    await client.query("BEGIN");

    // 1. Save the event and get its id.
    const eventResult = await client.query<{ id: string }>(
      "INSERT INTO events (type, payload) VALUES ($1, $2) RETURNING id",
      [request.type, request.payload],
    );
    const eventId = eventResult.rows[0].id;

    // 2. Try to add the key. If it is already there, no row is added.
    const keyResult = await client.query(
      `INSERT INTO idempotency_records (key, request_hash, event_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (key) DO NOTHING`,
      [key, requestHash, eventId],
    );

    if (keyResult.rowCount === 0) {
      // The key was used before: undo this request's event,
      // then compare with what the first request saved.
      await client.query("ROLLBACK");

      const existing = await client.query<{
        request_hash: string;
        event_id: string;
      }>(
        "SELECT request_hash, event_id FROM idempotency_records WHERE key = $1",
        [key],
      );
      const record = existing.rows[0];

      if (record.request_hash !== requestHash) {
        return { kind: "conflict" };
      }
      return { kind: "replayed", eventId: record.event_id };
    }

    // 3. New key: save the payment.
    await client.query(
      "INSERT INTO business_effects (event_id, amount, currency) VALUES ($1, $2, $3)",
      [eventId, request.payload.amount, request.payload.currency],
    );

    await client.query("COMMIT");
    return { kind: "created", eventId };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
