import { cache } from "react";
import { and, asc, eq, lte, sql } from "drizzle-orm";
import { clients, tasks } from "@/db/schema";
import { getDb, type Database } from "@/lib/db";
import { makeCurrencyContext, type Rates, type Currency } from "@/lib/currency";

export interface NotificationItem {
  id: string;
  kind: "task" | "followup";
  title: string;
  subtitle: string;
  href: string;
  overdue: boolean;
  /** ISO string para poder ordenar y mostrar en el cliente. */
  dueAt: string | null;
}

export interface NotificationFeed {
  items: NotificationItem[];
  count: number;
  overdueCount: number;
}

/**
 * Lo que hay que atender hoy: tareas vencidas o para hoy y seguimientos de
 * clientes abiertos cuya fecha ya llegó. Alimenta la campana del encabezado
 * y la sección «Qué hacer hoy» del resumen.
 */
export const getNotificationFeed = cache(async function getNotificationFeed(
  userId: string,
  db: Database = getDb(),
): Promise<NotificationFeed> {
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [taskRows, followUpRows] = await Promise.all([
    db
      .select({ task: tasks, clientName: clients.name, clientId: clients.id })
      .from(tasks)
      .leftJoin(clients, eq(tasks.clientId, clients.id))
      .where(
        and(
          eq(tasks.userId, userId),
          eq(tasks.done, false),
          lte(tasks.dueAt, endOfToday),
        ),
      )
      .orderBy(asc(tasks.dueAt))
      .limit(20),
    db
      .select()
      .from(clients)
      .where(
        and(
          eq(clients.userId, userId),
          lte(clients.nextFollowUpAt, endOfToday),
          sql`${clients.stage} NOT IN ('CERRADO_GANADO','CERRADO_PERDIDO')`,
        ),
      )
      .orderBy(asc(clients.nextFollowUpAt))
      .limit(20),
  ]);

  const items: NotificationItem[] = [];

  for (const row of taskRows) {
    if (!row.task.dueAt) continue;
    const due = new Date(row.task.dueAt);
    items.push({
      id: `task-${row.task.id}`,
      kind: "task",
      title: row.task.title,
      subtitle: row.clientName ?? "Personal",
      href: row.clientId ? `/clientes/${row.clientId}` : "/agenda",
      overdue: due < startOfToday,
      dueAt: due.toISOString(),
    });
  }

  for (const client of followUpRows) {
    if (!client.nextFollowUpAt) continue;
    const due = new Date(client.nextFollowUpAt);
    items.push({
      id: `followup-${client.id}`,
      kind: "followup",
      title: `Seguimiento con ${client.name}`,
      subtitle: client.zone ?? "Sin zona",
      href: `/clientes/${client.id}`,
      overdue: due < startOfToday,
      dueAt: due.toISOString(),
    });
  }

  items.sort((a, b) => {
    const aTime = a.dueAt ? new Date(a.dueAt).getTime() : 0;
    const bTime = b.dueAt ? new Date(b.dueAt).getTime() : 0;
    return aTime - bTime;
  });

  return {
    items,
    count: items.length,
    overdueCount: items.filter((item) => item.overdue).length,
  };
});

/** Contexto de moneda listo para pintar importes en el servidor. */
export async function getCurrencyContext(
  display: Currency,
  rates: Rates,
) {
  return makeCurrencyContext(display, rates);
}
