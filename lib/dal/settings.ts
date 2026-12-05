import { cache } from "react";
import { eq } from "drizzle-orm";
import { workspaceSettings } from "@/db/schema";
import { getDb, type Database } from "@/lib/db";
import {
  DEFAULT_RATES,
  isCurrency,
  type Currency,
  type Rates,
} from "@/lib/currency";

export interface SettingsRow {
  displayCurrency: Currency;
  rates: Rates;
}

export const getSettings = cache(async function getSettings(
  userId: string,
  db: Database = getDb(),
): Promise<SettingsRow> {
  const rows = await db
    .select()
    .from(workspaceSettings)
    .where(eq(workspaceSettings.userId, userId))
    .limit(1);

  const row = rows[0];
  if (!row) {
    return { displayCurrency: "AED", rates: { ...DEFAULT_RATES } };
  }

  return {
    displayCurrency: isCurrency(row.displayCurrency)
      ? row.displayCurrency
      : "AED",
    rates: { usd: row.rateUsd, eur: row.rateEur },
  };
});

export async function saveSettings(
  userId: string,
  input: { displayCurrency?: Currency; rates?: Rates },
  db: Database = getDb(),
) {
  const current = await getSettings(userId, db);

  const [saved] = await db
    .insert(workspaceSettings)
    .values({
      userId,
      displayCurrency: input.displayCurrency ?? current.displayCurrency,
      rateUsd: input.rates?.usd ?? current.rates.usd,
      rateEur: input.rates?.eur ?? current.rates.eur,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: workspaceSettings.userId,
      set: {
        ...(input.displayCurrency
          ? { displayCurrency: input.displayCurrency }
          : {}),
        ...(input.rates
          ? { rateUsd: input.rates.usd, rateEur: input.rates.eur }
          : {}),
        updatedAt: new Date(),
      },
    })
    .returning();

  return saved;
}
