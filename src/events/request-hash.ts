import { createHash } from "node:crypto";
import type { EventInput } from "./event-schema.js";

// Returns a copy of value with every object's keys in alphabetical order,
// so the same data always turns into the same JSON text.
function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortKeys);
  }

  if (value !== null && typeof value === "object") {
    const entries: [string, unknown][] = Object.entries(value);
    entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

    return Object.fromEntries(
      entries.map(([key, inner]) => [key, sortKeys(inner)]),
    );
  }

  return value;
}

export function hashRequest(request: EventInput): string {
  const hash = createHash("sha256");
  const text = JSON.stringify(sortKeys(request));
  hash.update(text);
  return hash.digest("hex");
}
