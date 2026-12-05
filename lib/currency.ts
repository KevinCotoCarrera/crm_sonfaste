/**
 * Monedas del CRM. El dirham de los Emiratos Árabes Unidos (AED) es la moneda
 * central: todas las conversiones pasan por AED usando las tasas configurables.
 */
export const CURRENCIES = ["AED", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

/** Moneda base del CRM. */
export const BASE_CURRENCY: Currency = "AED";

export const CURRENCY_LABEL: Record<Currency, string> = {
  AED: "Dirham EAU (AED)",
  USD: "Dólar (USD)",
  EUR: "Euro (EUR)",
};

export const CURRENCY_SHORT: Record<Currency, string> = {
  AED: "AED",
  USD: "USD",
  EUR: "EUR",
};

/** Cuántos AED vale una unidad de cada moneda. */
export interface Rates {
  usd: number;
  eur: number;
}

export const DEFAULT_RATES: Rates = { usd: 3.6725, eur: 4.05 };

export function isCurrency(value: unknown): value is Currency {
  return (
    typeof value === "string" && (CURRENCIES as readonly string[]).includes(value)
  );
}

export function rateFor(currency: Currency, rates: Rates): number {
  if (currency === "AED") return 1;
  if (currency === "USD") return rates.usd;
  return rates.eur;
}

/** Convierte un importe a la moneda central (AED). */
export function toBase(
  amount: number,
  currency: Currency,
  rates: Rates,
): number {
  return amount * rateFor(currency, rates);
}

/** Convierte entre dos monedas cualesquiera pasando por AED. */
export function convert(
  amount: number,
  from: Currency,
  to: Currency,
  rates: Rates,
): number {
  if (from === to) return amount;
  return toBase(amount, from, rates) / rateFor(to, rates);
}

export function formatMoney(
  amount: number | null | undefined,
  currency: Currency = BASE_CURRENCY,
): string {
  if (amount == null || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Formato corto para ejes de gráficos: 1,2 M AED · 850 mil AED. */
export function formatCompactMoney(
  amount: number | null | undefined,
  currency: Currency = BASE_CURRENCY,
): string {
  if (amount == null || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(amount);
}

/** Convierte y formatea en un solo paso. */
export function formatConverted(
  amount: number | null | undefined,
  from: Currency,
  to: Currency,
  rates: Rates,
): string {
  if (amount == null) return "—";
  return formatMoney(convert(amount, from, to, rates), to);
}

export interface CurrencyContext {
  display: Currency;
  rates: Rates;
  convert: (amount: number, from: Currency) => number;
  format: (amount: number | null | undefined, from: Currency) => string;
  /** Importes que ya están en la moneda base (AED). */
  formatBase: (amount: number | null | undefined) => string;
}

export function makeCurrencyContext(
  display: Currency,
  rates: Rates,
): CurrencyContext {
  return {
    display,
    rates,
    convert: (amount, from) => convert(amount, from, display, rates),
    format: (amount, from) => formatConverted(amount, from, display, rates),
    formatBase: (amount) =>
      formatConverted(amount, BASE_CURRENCY, display, rates),
  };
}

export function formatBudgetIn(
  min: number | null | undefined,
  max: number | null | undefined,
  display: Currency,
  rates: Rates,
): string {
  const money = (value: number) =>
    formatConverted(value, BASE_CURRENCY, display, rates);

  if (min == null && max == null) return "Presupuesto sin definir";
  if (min != null && max != null) return `${money(min)} – ${money(max)}`;
  if (max != null) return `Hasta ${money(max)}`;
  return `Desde ${money(min as number)}`;
}
