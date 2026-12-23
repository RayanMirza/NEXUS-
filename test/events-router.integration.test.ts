import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { once } from "node:events";
import type { Server } from "node:http";
import { postgres } from "../src/db/postgres.js";
import { randomUUID } from "node:crypto";
import { createApp } from "../src/app.js";
let server: Server;
let baseUrl: string;

// Start the app once on a free port, before any test runs.
beforeAll(async () => {
  server = createApp().listen(0, "127.0.0.1");
  await once(server, "listening");

  const address = server.address();
  if (!address || typeof address === "string") {
    throw new Error("Expected the test server to have a TCP address");
  }

  baseUrl = `http://127.0.0.1:${address.port}`;
});

// After all tests: stop the server, then close the Postgres pool,
// so Vitest is not left waiting on open connections.
afterAll(async () => {
  server.close();
  await once(server, "close");
  await postgres.end();
});
describe("POST /events", () => {
  // Proves: a new key with a valid payment returns 201 and the new event's id.
  it("returns 201 for a new key", async () => {
    // Prepare
    const key = randomUUID();
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    };

    // Run
    const response = await fetch(`${baseUrl}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json", // tells express.json() the body is JSON
        "Idempotency-Key": key,
      },
      body: JSON.stringify(payment), // fetch sends text, so turn the object into a string
    });

    // Check
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(typeof body.eventId).toBe("string");
  });
  // Proves: a retry with the same key and same payment returns 200 and the first event's id (no new event).
  it("returns 200 and the same eventId for a retry", async () => {
    // Prepare
    const key = randomUUID();
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    };

    // Run: the same request, twice
    const first = await fetch(`${baseUrl}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(payment),
    });
    const second = await fetch(`${baseUrl}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(payment),
    });

    // Check
    expect(first.status).toBe(201); // what did the first request do?
    expect(second.status).toBe(200); // what should a retry get?

    const firstBody = await first.json();
    const secondBody = await second.json();
    expect(secondBody.eventId).toBe(firstBody.eventId); // same event as which reply?
  });
  // Proves: reusing a key with a different payment returns 409.
  it("returns 409 when the same key is sent with a different payment", async () => {
    // Prepare
    const key = randomUUID();
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    };
    const changedPayment = {
      type: "payment",
      payload: { amount: 4000000, currency: "INR" }, // a different amount
    };

    // Run
    const first = await fetch(`${baseUrl}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(payment), // which payment first?
    });
    const second = await fetch(`${baseUrl}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key, // new key or the same key?
      },
      body: JSON.stringify(changedPayment), // which payment now?
    });

    // Check
    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
  });

  // Proves: a request without an Idempotency-Key header is rejected with 400.
  it("returns 400 when the Idempotency-Key header is missing", async () => {
    // Prepare: a valid payment, but no key
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    };

    // Run: no "Idempotency-Key" in the headers
    const response = await fetch(`${baseUrl}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payment),
    });

    // Check
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe(
      "Idempotency-Key header must be 1 to 255 characters",
    );
  });

  // Proves: a payment that breaks the schema is rejected with 400 and nothing is saved for its key.
  it("returns 400 and saves nothing when the payment is invalid", async () => {
    // Prepare: amount is text, not a number (the schema only accepts integers)
    const key = randomUUID();
    const badPayment = {
      type: "payment",
      payload: { amount: "5000000", currency: "INR" },
    };

    // Run
    const response = await fetch(`${baseUrl}/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(badPayment),
    });

    // Check: rejected...
    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error).toBe("Invalid event");

    // ...and the key was never saved, so the database was not touched.
    const records = await postgres.query(
      "SELECT key FROM idempotency_records WHERE key = $1",
      [key],
    );
    expect(records.rows).toHaveLength(0);
  });
});
