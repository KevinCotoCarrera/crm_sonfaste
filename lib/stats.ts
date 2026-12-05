import type { ClientSource } from "@/lib/domain/types";
import {
  isCurrency,
  toBase,
  type Currency,
  type Rates,
} from "@/lib/currency";

export interface ClosingLike {
  id: string;
  name: string;
  source: ClientSource;
  zone: string | null;
  closedPrice: number | null;
  closedCurrency: string;
  commissionBps: number | null;
  closedAt: Date | string | null;
}

export interface MonthBucket {
  key: string;
  label: string;
  volume: number;
  commission: number;
  count: number;
}

const monthLabel = new Intl.DateTimeFormat("es-ES", { month: "short" });

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function monthKeyOf(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
}

function closingDate(closing: ClosingLike): Date | null {
  if (!closing.closedAt) return null;
  const date =
    closing.closedAt instanceof Date
      ? closing.closedAt
      : new Date(closing.closedAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function priceInBase(closing: ClosingLike, rates: Rates): number {
  if (closing.closedPrice == null) return 0;
  const currency: Currency = isCurrency(closing.closedCurrency)
    ? closing.closedCurrency
    : "AED";
  return toBase(closing.closedPrice, currency, rates);
}

export function commissionInBase(
  closing: ClosingLike,
  rates: Rates,
): number {
  if (closing.commissionBps == null) return 0;
  return priceInBase(closing, rates) * (closing.commissionBps / 10_000);
}

/** Serie de los últimos `months` meses, del más antiguo al actual. */
export function buildMonthlySeries(
  closings: ClosingLike[],
  months: number,
  rates: Rates,
  now: Date = new Date(),
): MonthBucket[] {
  const buckets: MonthBucket[] = [];

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    buckets.push({
      key: monthKeyOf(date),
      label: monthLabel.format(date).replace(".", ""),
      volume: 0,
      commission: 0,
      count: 0,
    });
  }

  const index = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  for (const closing of closings) {
    const date = closingDate(closing);
    if (!date) continue;
    const bucket = index.get(monthKeyOf(date));
    if (!bucket) continue;
    bucket.count += 1;
    bucket.volume += priceInBase(closing, rates);
    bucket.commission += commissionInBase(closing, rates);
  }

  return buckets;
}

function closingDateOf(closing: ClosingLike): Date | null {
  if (!closing.closedAt) return null;
  const date =
    closing.closedAt instanceof Date
      ? closing.closedAt
      : new Date(closing.closedAt);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function closingsInMonth(
  closings: ClosingLike[],
  year: number,
  month: number,
): ClosingLike[] {
  return closings.filter((closing) => {
    const date = closingDateOf(closing);
    return (
      date != null && date.getFullYear() === year && date.getMonth() === month
    );
  });
}

export function totalsOf(closings: ClosingLike[], rates: Rates) {
  return closings.reduce(
    (acc, closing) => ({
      count: acc.count + 1,
      volume: acc.volume + priceInBase(closing, rates),
      commission: acc.commission + commissionInBase(closing, rates),
    }),
    { count: 0, volume: 0, commission: 0 },
  );
}

/** Desglose semanal dentro de un mes natural. */
export function buildWeeklySeries(
  closings: ClosingLike[],
  rates: Rates,
  year: number,
  month: number,
): MonthBucket[] {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const buckets: MonthBucket[] = [];

  for (let week = 0; week < 5; week += 1) {
    const start = week * 7 + 1;
    const end = Math.min(start + 6, daysInMonth);
    if (start > daysInMonth) break;
    buckets.push({
      key: `${year}-${pad(month + 1)}-w${week + 1}`,
      label: `${start}–${end}`,
      volume: 0,
      commission: 0,
      count: 0,
    });
  }

  for (const closing of closingsInMonth(closings, year, month)) {
    const date = closingDateOf(closing);
    if (!date) continue;
    const index = Math.min(Math.floor((date.getDate() - 1) / 7), buckets.length - 1);
    const bucket = buckets[index];
    if (!bucket) continue;
    bucket.count += 1;
    bucket.volume += priceInBase(closing, rates);
    bucket.commission += commissionInBase(closing, rates);
  }

  return buckets;
}

export function sumBuckets(buckets: MonthBucket[]) {
  return buckets.reduce(
    (acc, bucket) => ({
      count: acc.count + bucket.count,
      volume: acc.volume + bucket.volume,
      commission: acc.commission + bucket.commission,
    }),
    { count: 0, volume: 0, commission: 0 },
  );
}

/** Variación porcentual; null cuando no hay base de comparación. */
export function pctChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? null : null;
  return Math.round(((current - previous) / previous) * 100);
}

export function countBySource(
  closings: ClosingLike[],
): { source: ClientSource; count: number }[] {
  const counts = new Map<ClientSource, number>();
  for (const closing of closings) {
    counts.set(closing.source, (counts.get(closing.source) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([source, count]) => ({ source, count }))
    .sort((a, b) => b.count - a.count);
}

export function topZones(
  closings: ClosingLike[],
  rates: Rates,
  limit = 5,
): { zone: string; count: number; volume: number }[] {
  const map = new Map<string, { count: number; volume: number }>();
  for (const closing of closings) {
    const zone = closing.zone?.trim() || "Sin zona";
    const entry = map.get(zone) ?? { count: 0, volume: 0 };
    entry.count += 1;
    entry.volume += priceInBase(closing, rates);
    map.set(zone, entry);
  }
  return [...map.entries()]
    .map(([zone, value]) => ({ zone, ...value }))
    .sort((a, b) => b.volume - a.volume)
    .slice(0, limit);
}

/** Tasa de cierre: ganados sobre todos los procesos terminados. */
export function closeRate(won: number, lost: number): number | null {
  const total = won + lost;
  if (total === 0) return null;
  return Math.round((won / total) * 100);
}
