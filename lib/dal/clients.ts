import { and, asc, desc, eq, gte, ilike, lte, or, sql } from "drizzle-orm";
import { clients, interactions, properties, tasks } from "@/db/schema";
import type { ClientStage } from "@/lib/domain/types";
import { getDb, type Database } from "@/lib/db";
import type {
  ClientFilters,
  CreateClientInput,
  UpdateClientInput,
} from "@/lib/validation";

/**
 * Data-access layer. Every function takes the owning `userId` so a bug in a
 * route can never leak another user's rows. Server actions call into here —
 * UI components never query the database directly.
 */

const CLOSED_STAGES: ClientStage[] = ["CERRADO_GANADO", "CERRADO_PERDIDO"];

export async function listClients(
  userId: string,
  filters: ClientFilters = {},
  db: Database = getDb(),
) {
  const conditions = [eq(clients.userId, userId)];

  if (filters.stage) conditions.push(eq(clients.stage, filters.stage));
  if (filters.source) conditions.push(eq(clients.source, filters.source));

  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const search = or(
      ilike(clients.name, pattern),
      ilike(clients.phone, pattern),
      ilike(clients.email, pattern),
      ilike(clients.zone, pattern),
      ilike(clients.interest, pattern),
    );
    if (search) conditions.push(search);
  }

  return db
    .select()
    .from(clients)
    .where(and(...conditions))
    .orderBy(desc(clients.createdAt));
}

export async function getClient(
  userId: string,
  id: string,
  db: Database = getDb(),
) {
  const rows = await db
    .select()
    .from(clients)
    .where(and(eq(clients.id, id), eq(clients.userId, userId)))
    .limit(1);

  return rows[0] ?? null;
}

export async function getClientDetail(
  userId: string,
  id: string,
  db: Database = getDb(),
) {
  const client = await getClient(userId, id, db);
  if (!client) return null;

  const [history, reminders] = await Promise.all([
    db
      .select()
      .from(interactions)
      .where(
        and(
          eq(interactions.userId, userId),
          eq(interactions.clientId, client.id),
        ),
      )
      .orderBy(desc(interactions.occurredAt)),
    db
      .select()
      .from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.clientId, client.id)))
      .orderBy(asc(tasks.done), asc(tasks.dueAt)),
  ]);

  return { client, interactions: history, tasks: reminders };
}

export async function createClient(
  userId: string,
  input: CreateClientInput,
  db: Database = getDb(),
) {
  const { commissionPct, ...values } = input;

  const [created] = await db
    .insert(clients)
    .values({
      userId,
      ...values,
      commissionBps:
        commissionPct != null ? Math.round(commissionPct * 100) : null,
    })
    .returning();
  return created;
}

export async function updateClient(
  userId: string,
  input: UpdateClientInput,
  db: Database = getDb(),
) {
  const { id, commissionPct, ...values } = input;

  const [updated] = await db
    .update(clients)
    .set({
      ...values,
      commissionBps:
        commissionPct != null ? Math.round(commissionPct * 100) : null,
      updatedAt: new Date(),
    })
    .where(and(eq(clients.id, id), eq(clients.userId, userId)))
    .returning();

  return updated ?? null;
}

export async function updateClientStage(
  userId: string,
  id: string,
  stage: ClientStage,
  db: Database = getDb(),
) {
  const [updated] = await db
    .update(clients)
    .set({
      stage,
      updatedAt: new Date(),
      ...(stage === "CONTACTADO" || stage === "VISITA"
        ? { lastContactAt: new Date() }
        : {}),
    })
    .where(and(eq(clients.id, id), eq(clients.userId, userId)))
    .returning();

  return updated ?? null;
}

export async function deleteClient(
  userId: string,
  id: string,
  db: Database = getDb(),
) {
  const [deleted] = await db
    .delete(clients)
    .where(and(eq(clients.id, id), eq(clients.userId, userId)))
    .returning({ id: clients.id });

  return deleted ?? null;
}

/** Marca el último contacto real (llamada, WhatsApp, visita...). */
export async function recordClientContact(
  userId: string,
  id: string,
  at: Date = new Date(),
  db: Database = getDb(),
) {
  const [updated] = await db
    .update(clients)
    .set({ lastContactAt: at, updatedAt: new Date() })
    .where(and(eq(clients.id, id), eq(clients.userId, userId)))
    .returning();

  return updated ?? null;
}

/** Programa el próximo seguimiento del cliente. */
export async function setNextFollowUp(
  userId: string,
  id: string,
  at: Date | null,
  db: Database = getDb(),
) {
  const [updated] = await db
    .update(clients)
    .set({ nextFollowUpAt: at, updatedAt: new Date() })
    .where(and(eq(clients.id, id), eq(clients.userId, userId)))
    .returning();

  return updated ?? null;
}

/** Todos los clientes abiertos, agrupados por etapa para el tablero. */
export async function listPipeline(userId: string, db: Database = getDb()) {
  return db
    .select()
    .from(clients)
    .where(
      and(eq(clients.userId, userId), sql`${clients.stage} NOT IN ('CERRADO_GANADO','CERRADO_PERDIDO')`),
    )
    .orderBy(asc(clients.nextFollowUpAt), desc(clients.updatedAt));
}

export async function countClientsByStage(
  userId: string,
  db: Database = getDb(),
) {
  const rows = await db
    .select({ stage: clients.stage, count: sql<number>`count(*)::int` })
    .from(clients)
    .where(eq(clients.userId, userId))
    .groupBy(clients.stage);

  const counts: Record<ClientStage, number> = {
    NUEVO: 0,
    CONTACTADO: 0,
    CALIFICADO: 0,
    VISITA: 0,
    OFERTA: 0,
    CERRADO_GANADO: 0,
    CERRADO_PERDIDO: 0,
  };
  for (const row of rows) counts[row.stage] = row.count;
  return counts;
}

export async function getDashboardStats(
  userId: string,
  db: Database = getDb(),
) {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const inSevenDays = new Date();
  inSevenDays.setDate(inSevenDays.getDate() + 7);
  inSevenDays.setHours(23, 59, 59, 999);

  const [
    stageCounts,
    newThisMonth,
    propertyRows,
    dueTasks,
    followUps,
    recent,
    nextTasks,
    closures,
  ] = await Promise.all([
    countClientsByStage(userId, db),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(clients)
      .where(
        and(eq(clients.userId, userId), gte(clients.createdAt, startOfMonth)),
      ),
    db
      .select({ status: properties.status, count: sql<number>`count(*)::int` })
      .from(properties)
      .where(eq(properties.userId, userId))
      .groupBy(properties.status),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, userId),
          eq(tasks.done, false),
          lte(tasks.dueAt, endOfToday),
        ),
      ),
    db
      .select()
      .from(clients)
      .where(
        and(
          eq(clients.userId, userId),
          lte(clients.nextFollowUpAt, inSevenDays),
          sql`${clients.stage} NOT IN ('CERRADO_GANADO','CERRADO_PERDIDO')`,
        ),
      )
      .orderBy(asc(clients.nextFollowUpAt))
      .limit(6),
    db
      .select()
      .from(clients)
      .where(eq(clients.userId, userId))
      .orderBy(desc(clients.createdAt))
      .limit(5),
    db
      .select({ task: tasks, clientName: clients.name })
      .from(tasks)
      .leftJoin(clients, eq(tasks.clientId, clients.id))
      .where(
        and(
          eq(tasks.userId, userId),
          eq(tasks.done, false),
          lte(tasks.dueAt, inSevenDays),
        ),
      )
      .orderBy(asc(tasks.dueAt))
      .limit(6),
    db
      .select({
        id: clients.id,
        name: clients.name,
        closedPrice: clients.closedPrice,
        closedCurrency: clients.closedCurrency,
        commissionBps: clients.commissionBps,
        closedAt: clients.closedAt,
      })
      .from(clients)
      .where(
        and(eq(clients.userId, userId), eq(clients.stage, "CERRADO_GANADO")),
      )
      .orderBy(desc(clients.closedAt)),
  ]);

  const propertiesByStatus: Record<string, number> = {
    DISPONIBLE: 0,
    RESERVADA: 0,
    VENDIDA: 0,
    ALQUILADA: 0,
  };
  for (const row of propertyRows) propertiesByStatus[row.status] = row.count;

  const activeClients =
    stageCounts.NUEVO +
    stageCounts.CONTACTADO +
    stageCounts.CALIFICADO +
    stageCounts.VISITA +
    stageCounts.OFERTA;

  const totalClients = Object.values(stageCounts).reduce((a, b) => a + b, 0);

  return {
    stageCounts,
    activeClients,
    totalClients,
    newThisMonth: newThisMonth[0]?.count ?? 0,
    visits: stageCounts.VISITA,
    won: stageCounts.CERRADO_GANADO,
    lost: stageCounts.CERRADO_PERDIDO,
    propertiesAvailable: propertiesByStatus.DISPONIBLE,
    propertiesByStatus,
    dueTasks: dueTasks[0]?.count ?? 0,
    followUps,
    recent,
    nextTasks,
    closures,
  };
}

export async function listFollowUpCandidates(
  userId: string,
  db: Database = getDb(),
) {
  return db
    .select()
    .from(clients)
    .where(
      and(
        eq(clients.userId, userId),
        sql`${clients.stage} NOT IN ('CERRADO_GANADO','CERRADO_PERDIDO')`,
      ),
    )
    .orderBy(asc(clients.nextFollowUpAt))
    .limit(50);
}

export async function listClientsForPicker(
  userId: string,
  db: Database = getDb(),
) {
  return db
    .select({
      id: clients.id,
      name: clients.name,
      stage: clients.stage,
    })
    .from(clients)
    .where(
      and(
        eq(clients.userId, userId),
        sql`${clients.stage} NOT IN ('CERRADO_GANADO','CERRADO_PERDIDO')`,
      ),
    )
    .orderBy(asc(clients.name));
}

export async function countActiveClients(
  userId: string,
  db: Database = getDb(),
) {
  const rows = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(clients)
    .where(
      and(
        eq(clients.userId, userId),
        sql`${clients.stage} NOT IN ('CERRADO_GANADO','CERRADO_PERDIDO')`,
      ),
    );
  return rows[0]?.count ?? 0;
}

export { CLOSED_STAGES };
