import { describe, expect, it } from "vitest";
import { hashRequest } from "../src/events/request-hash";
describe("hashRequest", () => {
  it("gives the same fingerprint for the same request", () => {
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    } as const;
    const result = hashRequest(payment);
    const sec = hashRequest(payment);
    expect(result).toBe(sec);
  });

  it("gives the different fingerprint for diff amount", () => {
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    } as const;
    const payment2 = {
      type: "payment",
      payload: { amount: 9000000, currency: "INR" },
    } as const;
    const result = hashRequest(payment);
    const sec2 = hashRequest(payment2);
    expect(result).not.toBe(sec2);
  });
  it("gives the same fingerprint when fields are in diff order", () => {
    const payment = {
      type: "payment",
      payload: { amount: 5000000, currency: "INR" },
    } as const;
    const payment2 = {
      payload: { currency: "INR", amount: 5000000 },
      type: "payment",
    } as const;
    const result = hashRequest(payment);
    const sec2 = hashRequest(payment2);
    expect(result).toBe(sec2);
  });
});
