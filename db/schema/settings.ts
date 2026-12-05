import { doublePrecision, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * Configuración del espacio de trabajo. Una fila por usuaria.
 * El dirham de EAU (AED) es la moneda central: las tasas guardan cuántos
 * AED equivale 1 USD y 1 EUR.
 */
export const workspaceSettings = pgTable("workspace_settings", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** Moneda en la que se muestran los importes: AED, USD o EUR. */
  displayCurrency: text("display_currency").notNull().default("AED"),
  /** 1 USD = rateUsd AED. */
  rateUsd: doublePrecision("rate_usd").notNull().default(3.6725),
  /** 1 EUR = rateEur AED. */
  rateEur: doublePrecision("rate_eur").notNull().default(4.05),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
