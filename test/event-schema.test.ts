import { describe, expect, it } from "vitest";
import { eventSchema } from "../src/events/event-schema.js";

describe("event schema", () => {
  it("accepts a valid payment", () => {
    const result = eventSchema.safeParse({
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    });

    expect(result.success).toBe(true);
  });

  it.each([
    ["a negative amount", { amount: -500, currency: "INR" }],
    ["a zero amount", { amount: 0, currency: "INR" }],
    ["a decimal amount", { amount: 99.5, currency: "INR" }],
    ["a text amount", { amount: "5000000", currency: "INR" }],
    ["a missing currency", 30000],
  ])("rejects %s", (_name, payload) => {
    const result = eventSchema.safeParse({ type: "payment", payload });

    expect(result.success).toBe(false);

    expect(result.success).toBe(false);
  });
});
