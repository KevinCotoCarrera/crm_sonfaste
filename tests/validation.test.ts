import { describe, expect, it } from "vitest";
import {
  createClientSchema,
  createInteractionSchema,
  createPropertySchema,
  createTaskSchema,
  updateClientSchema,
} from "@/lib/validation";
import { cn, formatBudget, formatRelativeDay, initials } from "@/lib/utils";
import { convert, formatConverted, toBase } from "@/lib/currency";
import {
  buildMonthlySeries,
  buildWeeklySeries,
  closingsInMonth,
  closeRate,
  commissionInBase,
  pctChange,
  topZones,
  totalsOf,
  type ClosingLike,
} from "@/lib/stats";

describe("createClientSchema", () => {
  it("limpia espacios y convierte campos vacíos en null", () => {
    const parsed = createClientSchema.parse({
      name: "  María López  ",
      phone: "   ",
      email: "",
      source: "INSTAGRAM",
      stage: "NUEVO",
      budgetMin: "",
      budgetMax: "120000",
      zone: "  Naco ",
      interest: "",
      notes: "",
      nextFollowUpAt: "",
    });

    expect(parsed.name).toBe("María López");
    expect(parsed.phone).toBeNull();
    expect(parsed.email).toBeNull();
    expect(parsed.budgetMin).toBeNull();
    expect(parsed.budgetMax).toBe(120_000);
    expect(parsed.zone).toBe("Naco");
    expect(parsed.nextFollowUpAt).toBeNull();
  });

  it("rechaza un nombre vacío", () => {
    const result = createClientSchema.safeParse({ name: "   " });
    expect(result.success).toBe(false);
  });

  it("rechaza un correo inválido", () => {
    const result = createClientSchema.safeParse({
      name: "Cliente",
      email: "no-es-correo",
    });
    expect(result.success).toBe(false);
  });

  it("rechaza un presupuesto mínimo mayor que el máximo", () => {
    const result = createClientSchema.safeParse({
      name: "Cliente",
      budgetMin: 200_000,
      budgetMax: 100_000,
    });
    expect(result.success).toBe(false);
  });

  it("acepta fecha de seguimiento desde datetime-local", () => {
    const parsed = createClientSchema.parse({
      name: "Cliente",
      nextFollowUpAt: "2026-12-10T15:30",
    });
    expect(parsed.nextFollowUpAt).toBeInstanceOf(Date);
  });
});

describe("updateClientSchema", () => {
  it("exige un id", () => {
    const result = updateClientSchema.safeParse({ name: "Cliente" });
    expect(result.success).toBe(false);
  });
});

describe("createPropertySchema", () => {
  it("acepta una propiedad con precio y área", () => {
    const parsed = createPropertySchema.parse({
      title: "Apartamento 2 hab · Naco",
      type: "APARTAMENTO",
      operation: "VENTA",
      status: "DISPONIBLE",
      price: "115000",
      areaM2: "92",
      currency: "USD",
    });
    expect(parsed.price).toBe(115_000);
    expect(parsed.areaM2).toBe(92);
  });

  it("rechaza un título demasiado corto", () => {
    const result = createPropertySchema.safeParse({ title: "AB" });
    expect(result.success).toBe(false);
  });
});

describe("createInteractionSchema", () => {
  it("acepta un resumen y tipo válido", () => {
    const parsed = createInteractionSchema.parse({
      clientId: "c1",
      type: "WHATSAPP",
      summary: "Le envié tres opciones.",
    });
    expect(parsed.type).toBe("WHATSAPP");
  });

  it("rechaza un tipo desconocido", () => {
    const result = createInteractionSchema.safeParse({
      clientId: "c1",
      type: "TELEGRAMA",
      summary: "Hola",
    });
    expect(result.success).toBe(false);
  });
});

describe("createTaskSchema", () => {
  it("acepta un recordatorio sin cliente", () => {
    const parsed = createTaskSchema.parse({
      clientId: "",
      title: "Publicar reel",
      dueAt: "",
    });
    expect(parsed.clientId).toBeNull();
    expect(parsed.dueAt).toBeNull();
  });
});

describe("utils", () => {
  it("combina clases de Tailwind", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
  });

  it("arma iniciales", () => {
    expect(initials("María Fernanda López")).toBe("MF");
  });

  it("formatea un rango de presupuesto", () => {
    const text = formatBudget(90_000, 120_000);
    expect(text).toContain("90");
    expect(text).toContain("120");
  });

  it("muestra Hoy para la fecha actual", () => {
    expect(formatRelativeDay(new Date())).toBe("Hoy");
  });

  it("muestra Mañana para el día siguiente", () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(formatRelativeDay(tomorrow)).toBe("Mañana");
  });
});

describe("currency", () => {
  const rates = { usd: 4, eur: 5 };

  it("convierte dólares a dirhams usando la tasa", () => {
    expect(toBase(100, "USD", rates)).toBe(400);
  });

  it("convierte entre monedas pasando por AED", () => {
    expect(convert(500, "AED", "EUR", rates)).toBeCloseTo(100, 5);
  });

  it("no cambia importes en la misma moneda", () => {
    expect(convert(500, "AED", "AED", rates)).toBe(500);
  });

  it("formatea el importe convertido", () => {
    const text = formatConverted(100, "USD", "AED", rates);
    expect(text).toContain("400");
    expect(text).toContain("AED");
  });
});

describe("stats", () => {
  const rates = { usd: 4, eur: 5 };
  const base = {
    id: "c1",
    name: "Cliente",
    source: "INSTAGRAM" as const,
    zone: "Dubai Marina",
    commissionBps: 200,
  };
  const closings: ClosingLike[] = [
    {
      ...base,
      closedPrice: 1_000_000,
      closedCurrency: "AED",
      closedAt: new Date(2026, 11, 3),
    },
    {
      ...base,
      id: "c2",
      closedPrice: 100_000,
      closedCurrency: "USD",
      closedAt: new Date(2026, 10, 10),
    },
  ];

  it("construye 12 meses y coloca cada cierre en su mes", () => {
    const series = buildMonthlySeries(closings, 12, rates, new Date(2026, 11, 5));
    expect(series).toHaveLength(12);
    expect(series[11].key).toBe("2026-12");
    expect(series[11].count).toBe(1);
    expect(series[11].volume).toBe(1_000_000);
    expect(series[10].volume).toBe(400_000);
  });

  it("calcula la comisión en moneda base", () => {
    expect(commissionInBase(closings[0], rates)).toBe(20_000);
  });

  it("calcula la tasa de cierre", () => {
    expect(closeRate(3, 1)).toBe(75);
    expect(closeRate(0, 0)).toBeNull();
  });

  it("calcula la variación mensual", () => {
    expect(pctChange(120, 100)).toBe(20);
    expect(pctChange(100, 0)).toBeNull();
  });

  it("agrupa zonas por volumen", () => {
    const zones = topZones(closings, rates);
    expect(zones[0].zone).toBe("Dubai Marina");
    expect(zones[0].count).toBe(2);
    expect(zones[0].volume).toBe(1_400_000);
  });
});

describe("natural month view", () => {
  const rates = { usd: 4, eur: 5 };
  const closings: ClosingLike[] = [
    {
      id: "a",
      name: "A",
      source: "INSTAGRAM",
      zone: "Dubai Marina",
      closedPrice: 1_000_000,
      closedCurrency: "AED",
      commissionBps: 200,
      closedAt: new Date(2026, 10, 10),
    },
    {
      id: "b",
      name: "B",
      source: "FACEBOOK",
      zone: "JLT",
      closedPrice: 500_000,
      closedCurrency: "AED",
      commissionBps: 200,
      closedAt: new Date(2026, 10, 25),
    },
    {
      id: "c",
      name: "C",
      source: "TIKTOK",
      zone: "JLT",
      closedPrice: 900_000,
      closedCurrency: "AED",
      commissionBps: 200,
      closedAt: new Date(2026, 9, 5),
    },
  ];

  it("filtra solo el mes natural elegido", () => {
    expect(closingsInMonth(closings, 2026, 10)).toHaveLength(2);
    expect(closingsInMonth(closings, 2026, 9)).toHaveLength(1);
    expect(closingsInMonth(closings, 2026, 8)).toHaveLength(0);
  });

  it("suma volumen y comisiones del mes", () => {
    const totals = totalsOf(closingsInMonth(closings, 2026, 10), rates);
    expect(totals.count).toBe(2);
    expect(totals.volume).toBe(1_500_000);
    expect(totals.commission).toBe(30_000);
  });

  it("agrupa el mes por semanas", () => {
    const weeks = buildWeeklySeries(closings, rates, 2026, 10);
    expect(weeks).toHaveLength(5);
    expect(weeks[1].count).toBe(1); // 8–14
    expect(weeks[3].count).toBe(1); // 22–28
    expect(weeks[3].volume).toBe(500_000);
  });
});
