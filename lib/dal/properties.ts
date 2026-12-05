import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import { properties } from "@/db/schema";
import { getDb, type Database } from "@/lib/db";
import type {
  CreatePropertyInput,
  PropertyFilters,
  UpdatePropertyInput,
} from "@/lib/validation";

export async function listProperties(
  userId: string,
  filters: PropertyFilters = {},
  db: Database = getDb(),
) {
  const conditions = [eq(properties.userId, userId)];

  if (filters.operation) {
    conditions.push(eq(properties.operation, filters.operation));
  }
  if (filters.status) conditions.push(eq(properties.status, filters.status));

  if (filters.q) {
    const pattern = `%${filters.q}%`;
    const search = or(
      ilike(properties.title, pattern),
      ilike(properties.zone, pattern),
      ilike(properties.address, pattern),
    );
    if (search) conditions.push(search);
  }

  return db
    .select()
    .from(properties)
    .where(and(...conditions))
    .orderBy(desc(properties.createdAt));
}

export async function getProperty(
  userId: string,
  id: string,
  db: Database = getDb(),
) {
  const rows = await db
    .select()
    .from(properties)
    .where(and(eq(properties.id, id), eq(properties.userId, userId)))
    .limit(1);

  return rows[0] ?? null;
}

export async function createProperty(
  userId: string,
  input: CreatePropertyInput,
  db: Database = getDb(),
) {
  const [created] = await db
    .insert(properties)
    .values({ userId, ...input })
    .returning();
  return created;
}

export async function updateProperty(
  userId: string,
  input: UpdatePropertyInput,
  db: Database = getDb(),
) {
  const { id, ...values } = input;

  const [updated] = await db
    .update(properties)
    .set({ ...values, updatedAt: new Date() })
    .where(and(eq(properties.id, id), eq(properties.userId, userId)))
    .returning();

  return updated ?? null;
}

export async function updatePropertyStatus(
  userId: string,
  id: string,
  status: (typeof properties.$inferSelect)["status"],
  db: Database = getDb(),
) {
  const [updated] = await db
    .update(properties)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(properties.id, id), eq(properties.userId, userId)))
    .returning();

  return updated ?? null;
}

export async function deleteProperty(
  userId: string,
  id: string,
  db: Database = getDb(),
) {
  const [deleted] = await db
    .delete(properties)
    .where(and(eq(properties.id, id), eq(properties.userId, userId)))
    .returning({ id: properties.id });

  return deleted ?? null;
}

export async function getPropertyStats(
  userId: string,
  rates: { usd: number; eur: number },
  db: Database = getDb(),
) {
  const rows = await db
    .select({
      status: properties.status,
      price: properties.price,
      currency: properties.currency,
    })
    .from(properties)
    .where(eq(properties.userId, userId));

  const byStatus: Record<string, { count: number; value: number }> = {
    DISPONIBLE: { count: 0, value: 0 },
    RESERVADA: { count: 0, value: 0 },
    VENDIDA: { count: 0, value: 0 },
    ALQUILADA: { count: 0, value: 0 },
  };

  const rateOf = (currency: string) =>
    currency === "USD" ? rates.usd : currency === "EUR" ? rates.eur : 1;

  for (const row of rows) {
    const bucket = byStatus[row.status];
    if (!bucket) continue;
    bucket.count += 1;
    // El total se acumula en la moneda central (AED).
    bucket.value += (row.price ?? 0) * rateOf(row.currency);
  }

  const total = Object.values(byStatus).reduce(
    (acc, item) => ({
      count: acc.count + item.count,
      value: acc.value + item.value,
    }),
    { count: 0, value: 0 },
  );

  return { byStatus, total };
}

export async function listAvailableProperties(
  userId: string,
  db: Database = getDb(),
) {
  return db
    .select()
    .from(properties)
    .where(
      and(
        eq(properties.userId, userId),
        eq(properties.status, "DISPONIBLE"),
      ),
    )
    .orderBy(asc(properties.price));
}
