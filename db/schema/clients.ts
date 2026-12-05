import { sql } from "drizzle-orm";
import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { clientSourceEnum, clientStageEnum } from "./enums";

/**
 * Un prospecto o cliente. Cada fila pertenece a un `userId`: el CRM es privado
 * y ninguna consulta debe cruzar esa frontera.
 */
export const clients = pgTable(
  "clients",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone"),
    email: text("email"),
    source: clientSourceEnum("source").notNull().default("INSTAGRAM"),
    stage: clientStageEnum("stage").notNull().default("NUEVO"),
    /** Presupuesto en dólares; `null` = todavía no lo dijo. */
    budgetMin: integer("budget_min"),
    budgetMax: integer("budget_max"),
    zone: text("zone"),
    /** Qué busca: "2 habitaciones, con balcón, cerca del centro". */
    interest: text("interest"),
    notes: text("notes"),
    lastContactAt: timestamp("last_contact_at", { withTimezone: true }),
    nextFollowUpAt: timestamp("next_follow_up_at", { withTimezone: true }),
    /** Datos del cierre (cuando la etapa es CERRADO_GANADO). */
    closedPrice: integer("closed_price"),
    closedCurrency: text("closed_currency").notNull().default("AED"),
    /** Comisión en puntos base: 350 = 3,5 %. */
    commissionBps: integer("commission_bps"),
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("clients_user_id_idx").on(table.userId),
    index("clients_stage_idx").on(table.stage),
    index("clients_follow_up_idx").on(table.nextFollowUpAt),
  ],
);
