import { Router } from "express";
import { z } from "zod";
import { eventSchema } from "./event-schema.js";
import { recordPayment } from "./record-payment.js";

const idempotencyKeySchema = z.string().min(1).max(255);

export const eventsRouter = Router();

eventsRouter.post("/events", async (req, res) => {
  // 1. The key must be present and 1 to 255 characters long.
  const key = idempotencyKeySchema.safeParse(req.get("Idempotency-Key"));
  if (!key.success) {
    res
      .status(400)
      .json({ error: "Idempotency-Key header must be 1 to 255 characters" });
    return;
  }

  // 2. The body must match the event rules.
  const body = eventSchema.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "Invalid event", issues: body.error.issues });
    return;
  }

  // 3. Save it, then turn the result into a status code.
  // If recordPayment throws, Express 5 passes the error on and replies 500.
  const result = await recordPayment(body.data, key.data);

  switch (result.kind) {
    case "created":
      res.status(201).json({ eventId: result.eventId });
      return;
    case "replayed":
      res.status(200).json({ eventId: result.eventId });
      return;
    case "conflict":
      res.status(409).json({
        error: "Idempotency-Key was already used with a different request",
      });
      return;
  }
});
