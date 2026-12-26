// Demo 1 (Phase 2 proof): send the same INR 50,000 payment 100 times at once
// with one Idempotency-Key, then print what the API replied and what the
// database holds. Needs PostgreSQL running and migrations applied.
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import type { Server } from "node:http";
import { z } from "zod";
import { createApp } from "../src/app.js";
import { postgres } from "../src/db/postgres.js";
import { sendConcurrentPayments } from "./send-concurrent-payments.js";

const REQUEST_COUNT = 100;

// Successful replies look like { eventId: "..." }. Anything else is ignored.
const successBodySchema = z.object({ eventId: z.string() });

async function main(): Promise<void> {
  // 1. Start the app on a free port (same as the test's beforeAll).
  const server: Server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");

  try {
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("Expected the demo server to have a TCP address");
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;

    // 2. A fresh key each run, so old rows can never change the counts.
    const key = randomUUID();
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" }, // paise = INR 50,000
    };

    // 3. Fire all requests at once.
    const responses = await sendConcurrentPayments(
      baseUrl,
      key,
      payment,
      REQUEST_COUNT,
    );

    // 4. Count the status codes.
    const statuses = responses.map((response) => response.status);
    const created = statuses.filter((status) => status === 201).length;
    const replayed = statuses.filter((status) => status === 200).length;
    const other = statuses.length - created - replayed;

    // 5. Collect the distinct eventIds from successful replies.
    const bodies: unknown[] = await Promise.all(
      responses.map((response) => response.json()),
    );
    const eventIds = new Set<string>();
    for (const body of bodies) {
      const parsed = successBodySchema.safeParse(body);
      if (parsed.success) {
        eventIds.add(parsed.data.eventId);
      }
    }

    // 6. Ask the database, by key (does not trust the HTTP replies).
    const keyRows = await postgres.query<{ count: number }>(
      "SELECT count(*)::int AS count FROM idempotency_records WHERE key = $1",
      [key],
    );
    const paymentRows = await postgres.query<{ count: number }>(
      `SELECT count(*)::int AS count
       FROM business_effects be
       JOIN idempotency_records ir ON ir.event_id = be.event_id
       WHERE ir.key = $1`,
      [key],
    );
    const keyCount = keyRows.rows[0].count;
    const paymentCount = paymentRows.rows[0].count;

    // 7. Print the proof and decide PASS or FAIL.
    const pass =
      created === 1 &&
      replayed === REQUEST_COUNT - 1 &&
      other === 0 &&
      eventIds.size === 1 &&
      keyCount === 1 &&
      paymentCount === 1;

    console.log(
      `Demo 1: ${REQUEST_COUNT} concurrent POST /events, same Idempotency-Key`,
    );
    console.log(`key: ${key}   amount: 5000000 paise (INR 50,000)`);
    console.log("");
    console.log(`201 Created            : ${created}`);
    console.log(`200 Replayed           : ${replayed}`);
    console.log(`other statuses         : ${other}`);
    console.log(`distinct eventIds      : ${eventIds.size}`);
    console.log(`idempotency_records    : ${keyCount}`);
    console.log(`business_effects       : ${paymentCount}`);
    console.log("");
    console.log(pass ? "RESULT: PASS" : "RESULT: FAIL");

    if (!pass) {
      process.exitCode = 1;
    }
  } finally {
    // 8. Always clean up, even if a step above threw.
    server.close();
    await once(server, "close");
    await postgres.end();
  }
}

main().catch((error: unknown) => {
  console.error("Demo 1 crashed:", error);
  process.exitCode = 1;
});
