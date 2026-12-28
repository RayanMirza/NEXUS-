import type { ColumnDefinitions, MigrationBuilder } from "node-pg-migrate";

export const shorthands: ColumnDefinitions | undefined = undefined;

export async function up(pgm: MigrationBuilder): Promise<void> {
  pgm.addColumns("events", {
    status: {
      type: "text",
      notNull: true,
      default: "pending",
      check: "status In('pending','done')",
    },
  });

  pgm.sql(`
    UPDATE events SET status = 'done'
    WHERE id IN (SELECT event_id FROM business_effects)
  `);
}
export async function down(pgm: MigrationBuilder): Promise<void> {
  pgm.dropColumns("events", ["status"]);
}
