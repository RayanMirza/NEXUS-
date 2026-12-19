import { z } from "zod";

export const eventSchema = z.strictObject({
  type: z.literal("payment"),
  payload: z.strictObject({
    amount: z.int().positive().max(2_147_483_647),
    currency: z.literal("INR"),
  }),
});

export type EventInput = z.infer<typeof eventSchema>;
