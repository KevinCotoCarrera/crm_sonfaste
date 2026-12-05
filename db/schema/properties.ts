import { sql } from "drizzle-orm";
import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";
import {
  propertyOperationEnum,
  propertyStatusEnum,
  propertyTypeEnum,
} from "./enums";

/** Una propiedad del inventario (propia o captada para un cliente). */
export const properties = pgTable(
  "properties",
  {
    id: text("id")
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    type: propertyTypeEnum("type").notNull().default("APARTAMENTO"),
    operation: propertyOperationEnum("operation").notNull().default("VENTA"),
    status: propertyStatusEnum("status").notNull().default("DISPONIBLE"),
    /** Precio en la moneda indicada, sin decimales. */
    price: integer("price"),
    currency: text("currency").notNull().default("AED"),
    zone: text("zone"),
    address: text("address"),
    bedrooms: integer("bedrooms"),
    bathrooms: integer("bathrooms"),
    areaM2: integer("area_m2"),
    url: text("url"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("properties_user_id_idx").on(table.userId),
    index("properties_status_idx").on(table.status),
  ],
);
