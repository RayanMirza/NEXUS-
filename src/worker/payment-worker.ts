import { redis } from "../redis/client.js";

export async function ensureGroup(
  stream: string,
  group: string,
): Promise<void> {
  try {
    await redis.xGroupCreate(stream, group, "0", { MKSTREAM: true });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("BUSYGROUP")) {
      return;
    }
    throw error;
  }
}
