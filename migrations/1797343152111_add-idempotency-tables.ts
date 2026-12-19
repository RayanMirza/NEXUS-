import type { ColumnDefinitions, MigrationBuilder } from "node-pg-migrate";

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.addColumns("events", {
    type: { type: "text", notNull: true },
    payload: { type: "jsonb", notNull: true },
  });
  pgm.createTable("idempotency_records", {
    key: { type: "text", primaryKey: true },
    request_hash: { type: "text", notNull: true },
    event_id: { type: "uuid", notNull: true, references: "events" },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });
  pgm.createTable("business_effects", {
    id: {
      type: "uuid",
      primaryKey: true,
      default: pgm.func("gen_random_uuid()"),
    },
    event_id: {
      type: "uuid",
      notNull: true,
      unique: true,
      references: "events",
    },
    amount: { type: "integer", notNull: true },
    currency: { type: "text", notNull: true },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("now()"),
    },
  });
}

export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropTable("business_effects");
  pgm.dropTable("idempotency_records");
  pgm.dropColumns("events", ["type", "payload"]);
}
