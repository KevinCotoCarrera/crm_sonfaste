import { and, desc, eq } from "drizzle-orm";
import { clients } from "@/db/schema";
import { getDb, type Database } from "@/lib/db";
import type { ClosingLike } from "@/lib/stats";

/** Todos los cierres ganados, con lo necesario para las estadísticas. */
export async function listClosings(
  userId: string,
  db: Database = getDb(),
): Promise<ClosingLike[]> {
  return db
    .select({
      id: clients.id,
      name: clients.name,
      source: clients.source,
      zone: clients.zone,
      closedPrice: clients.closedPrice,
      closedCurrency: clients.closedCurrency,
      commissionBps: clients.commissionBps,
      closedAt: clients.closedAt,
    })
    .from(clients)
    .where(
      and(eq(clients.userId, userId), eq(clients.stage, "CERRADO_GANADO")),
    )
    .orderBy(desc(clients.closedAt));
}

export async function listRecentClosings(
  userId: string,
  limit = 6,
  db: Database = getDb(),
) {
  return db
    .select({
      id: clients.id,
      name: clients.name,
      zone: clients.zone,
      source: clients.source,
      closedPrice: clients.closedPrice,
      closedCurrency: clients.closedCurrency,
      commissionBps: clients.commissionBps,
      closedAt: clients.closedAt,
    })
    .from(clients)
    .where(
      and(eq(clients.userId, userId), eq(clients.stage, "CERRADO_GANADO")),
    )
    .orderBy(desc(clients.closedAt))
    .limit(limit);
}
