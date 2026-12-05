import { and, desc, eq } from "drizzle-orm";
import { interactions } from "@/db/schema";
import { getDb, type Database } from "@/lib/db";
import type { CreateInteractionInput } from "@/lib/validation";

export async function listClientInteractions(
  userId: string,
  clientId: string,
  db: Database = getDb(),
) {
  return db
    .select()
    .from(interactions)
    .where(
      and(eq(interactions.userId, userId), eq(interactions.clientId, clientId)),
    )
    .orderBy(desc(interactions.occurredAt));
}

export async function createInteraction(
  userId: string,
  input: CreateInteractionInput,
  db: Database = getDb(),
) {
  const [created] = await db
    .insert(interactions)
    .values({
      userId,
      clientId: input.clientId,
      type: input.type,
      summary: input.summary,
      ...(input.occurredAt ? { occurredAt: input.occurredAt } : {}),
    })
    .returning();

  return created;
}

export async function deleteInteraction(
  userId: string,
  id: string,
  db: Database = getDb(),
) {
  const [deleted] = await db
    .delete(interactions)
    .where(and(eq(interactions.id, id), eq(interactions.userId, userId)))
    .returning({ id: interactions.id });

  return deleted ?? null;
}

export async function countInteractions(
  userId: string,
  db: Database = getDb(),
) {
  const rows = await db
    .select({ id: interactions.id })
    .from(interactions)
    .where(eq(interactions.userId, userId));
  return rows.length;
}
