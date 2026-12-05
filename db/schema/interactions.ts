import { sql } from "drizzle-orm";
import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { clients } from "./clients";
import { interactionTypeEnum } from "./enums";

/** Historial de contacto con un cliente: llamadas, WhatsApp, visitas, notas. */
export const interactions = pgTable(
  "interactions",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    clientId: text("client_id")
      .notNull()
      .references(() => clients.id, { onDelete: "cascade" }),
    type: interactionTypeEnum("type").notNull().default("WHATSAPP"),
    summary: text("summary").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("interactions_user_id_idx").on(table.userId),
    index("interactions_client_id_idx").on(table.clientId),
  ],
);
