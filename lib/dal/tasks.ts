import { and, asc, eq, lte } from "drizzle-orm";
import { clients, tasks } from "@/db/schema";
import { getDb, type Database } from "@/lib/db";
import type { CreateTaskInput } from "@/lib/validation";

export async function listTasks(
  userId: string,
  options: { done?: boolean; clientId?: string } = {},
  db: Database = getDb(),
) {
  const conditions = [eq(tasks.userId, userId)];

  if (options.done !== undefined) {
    conditions.push(eq(tasks.done, options.done));
  }
  if (options.clientId) conditions.push(eq(tasks.clientId, options.clientId));

  return db
    .select()
    .from(tasks)
    .where(and(...conditions))
    .orderBy(asc(tasks.done), asc(tasks.dueAt));
}

export async function listAgenda(
  userId: string,
  db: Database = getDb(),
) {
  return db
    .select({ task: tasks, clientName: clients.name, clientId: clients.id })
    .from(tasks)
    .leftJoin(clients, eq(tasks.clientId, clients.id))
    .where(eq(tasks.userId, userId))
    .orderBy(asc(tasks.done), asc(tasks.dueAt));
}

export async function listDueTasks(
  userId: string,
  before: Date,
  db: Database = getDb(),
) {
  return db
    .select({ task: tasks, clientName: clients.name, clientId: clients.id })
    .from(tasks)
    .leftJoin(clients, eq(tasks.clientId, clients.id))
    .where(
      and(
        eq(tasks.userId, userId),
        eq(tasks.done, false),
        lte(tasks.dueAt, before),
      ),
    )
    .orderBy(asc(tasks.dueAt));
}

export async function createTask(
  userId: string,
  input: CreateTaskInput,
  db: Database = getDb(),
) {
  const [created] = await db
    .insert(tasks)
    .values({
      userId,
      clientId: input.clientId ?? null,
      title: input.title,
      ...(input.dueAt ? { dueAt: input.dueAt } : {}),
    })
    .returning();

  return created;
}

export async function setTaskDone(
  userId: string,
  id: string,
  done: boolean,
  db: Database = getDb(),
) {
  const [updated] = await db
    .update(tasks)
    .set({ done })
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
    .returning();

  return updated ?? null;
}

export async function deleteTask(
  userId: string,
  id: string,
  db: Database = getDb(),
) {
  const [deleted] = await db
    .delete(tasks)
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
    .returning({ id: tasks.id });

  return deleted ?? null;
}
