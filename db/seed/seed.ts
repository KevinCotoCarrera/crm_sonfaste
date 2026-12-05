import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import {
  account as authAccount,
  clients,
  interactions,
  properties,
  tasks,
  user,
  workspaceSettings,
} from "../schema";
import type { Database } from "../../lib/db";

export interface SeedOptions {
  email: string;
  password: string;
  name: string;
  demo?: boolean;
}

function monthsAgo(months: number, day = 15): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() - months, day, 12, 0, 0);
}

function daysFromNow(days: number, hour = 9): Date {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date;
}

/**
 * Idempotent seed: creates the admin user (if missing), ensures a credential
 * account and the currency settings, and optionally adds realistic demo data
 * with AED as the central currency. Safe to re-run.
 */
export async function runSeed(db: Database, options: SeedOptions) {
  const email = options.email.toLowerCase();

  const existing = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);

  let userId = existing[0]?.id;

  if (!userId) {
    userId = randomUUID();
    await db.insert(user).values({
      id: userId,
      name: options.name,
      email,
      emailVerified: true,
      role: "ADMIN",
      status: "ACTIVE",
    });
  }

  const credential = await db
    .select({ id: authAccount.id })
    .from(authAccount)
    .where(eq(authAccount.userId, userId))
    .limit(1);

  if (credential.length === 0) {
    const passwordHash = await hashPassword(options.password);
    await db.insert(authAccount).values({
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
    });
  }

  // Moneda central AED; tasas editables desde Ajustes.
  await db
    .insert(workspaceSettings)
    .values({
      userId,
      displayCurrency: "AED",
      rateUsd: 3.6725,
      rateEur: 4.05,
    })
    .onConflictDoNothing();

  if (options.demo) {
    const seeded = await db
      .select({ id: clients.id })
      .from(clients)
      .where(eq(clients.userId, userId))
      .limit(1);

    if (seeded.length === 0) {
      const insertedClients = await db
        .insert(clients)
        .values([
          {
            userId,
            name: "María Fernanda López",
            phone: "+971 50 555 0142",
            email: "maria.lopez@example.com",
            source: "INSTAGRAM",
            stage: "CALIFICADO",
            budgetMin: 900_000,
            budgetMax: 1_200_000,
            zone: "Dubai Marina",
            interest:
              "Apartamento de 2 habitaciones con balcón, listo para financiamiento. Le urge antes de marzo.",
            notes: "Prefiere WhatsApp después de las 6 pm.",
            lastContactAt: daysFromNow(-2, 18),
            nextFollowUpAt: daysFromNow(1, 10),
          },
          {
            userId,
            name: "José Manuel Pérez",
            phone: "+971 55 555 0177",
            source: "WHATSAPP",
            stage: "VISITA",
            budgetMin: 1_800_000,
            budgetMax: 2_200_000,
            zone: "Arabian Ranches",
            interest: "Townhouse de 3 habitaciones con jardín y espacio para dos carros.",
            notes: "Visita confirmada con su esposa.",
            lastContactAt: daysFromNow(-1, 16),
            nextFollowUpAt: daysFromNow(0, 15),
          },
          {
            userId,
            name: "Carolina Núñez",
            phone: "+971 52 555 0310",
            source: "TIKTOK",
            stage: "NUEVO",
            budgetMin: 500_000,
            budgetMax: 650_000,
            zone: "JLT",
            interest: "Estudio para inversión y renta corta.",
            nextFollowUpAt: daysFromNow(3, 11),
          },
          {
            userId,
            name: "Luis Alberto Gómez",
            phone: "+971 56 555 0221",
            email: "luis.gomez@example.com",
            source: "FACEBOOK",
            stage: "OFERTA",
            budgetMin: 3_000_000,
            budgetMax: 3_600_000,
            zone: "Palm Jumeirah",
            interest: "Villa con piscina para familia de 5.",
            notes: "Hizo oferta de 3.200.000 AED. Espera respuesta del propietario.",
            lastContactAt: daysFromNow(-3, 12),
            nextFollowUpAt: daysFromNow(2, 9),
          },
          {
            userId,
            name: "Ana Sofía Ramírez",
            phone: "+971 50 555 0455",
            source: "REFERIDO",
            stage: "CONTACTADO",
            budgetMin: 1_100_000,
            budgetMax: 1_400_000,
            zone: "Business Bay",
            interest: "Apartamento remodelado, mínimo 2 habitaciones.",
            lastContactAt: daysFromNow(-4, 10),
            nextFollowUpAt: daysFromNow(4, 17),
          },
          {
            userId,
            name: "Pedro Martínez",
            phone: "+971 54 555 0612",
            source: "PORTAL",
            stage: "CERRADO_PERDIDO",
            budgetMin: 700_000,
            zone: "Al Barsha",
            interest: "Buscaba apartamento pequeño.",
            notes: "Compró con otra agencia. Mantener en la lista para futuras referencias.",
            lastContactAt: daysFromNow(-20, 9),
          },
          {
            userId,
            name: "Rosa Delgado",
            phone: "+971 58 555 0788",
            email: "rosa.delgado@example.com",
            source: "INSTAGRAM",
            stage: "CERRADO_GANADO",
            budgetMin: 1_050_000,
            budgetMax: 1_050_000,
            zone: "Dubai Hills",
            interest: "Apartamento familiar de 3 habitaciones.",
            notes: "Cerró en 1.050.000 AED. Excelente para pedir referidos.",
            lastContactAt: daysFromNow(-3, 11),
            closedPrice: 1_050_000,
            closedCurrency: "AED",
            commissionBps: 200,
            closedAt: daysFromNow(-3, 11),
          },

          {
            userId,
            name: "Ahmed Al Mansouri",
            phone: "+971 50 555 0911",
            source: "FACEBOOK",
            stage: "CERRADO_GANADO",
            budgetMin: 1_350_000,
            budgetMax: 1_350_000,
            zone: "Dubai Hills",
            interest: "Villa familiar de 4 habitaciones.",
            notes: "Cierre en Dubai Hills.",
            lastContactAt: monthsAgo(1),
            closedPrice: 1_350_000,
            closedCurrency: "AED",
            commissionBps: 200,
            closedAt: monthsAgo(1),
          },
          {
            userId,
            name: "Sofía Torres",
            phone: "+971 52 555 0922",
            source: "INSTAGRAM",
            stage: "CERRADO_GANADO",
            budgetMin: 720_000,
            budgetMax: 720_000,
            zone: "JLT",
            interest: "Estudio para renta.",
            lastContactAt: monthsAgo(2),
            closedPrice: 720_000,
            closedCurrency: "AED",
            commissionBps: 200,
            closedAt: monthsAgo(2),
          },
          {
            userId,
            name: "Rami Haddad",
            phone: "+971 55 555 0933",
            source: "REFERIDO",
            stage: "CERRADO_GANADO",
            budgetMin: 1_100_000,
            budgetMax: 1_100_000,
            zone: "Business Bay",
            interest: "Apartamento de 2 habitaciones.",
            lastContactAt: monthsAgo(2, 22),
            closedPrice: 1_100_000,
            closedCurrency: "AED",
            commissionBps: 250,
            closedAt: monthsAgo(2, 22),
          },
          {
            userId,
            name: "Elena Petrova",
            phone: "+971 56 555 0944",
            source: "TIKTOK",
            stage: "CERRADO_GANADO",
            budgetMin: 980_000,
            budgetMax: 980_000,
            zone: "Dubai Marina",
            interest: "Apartamento con vista al mar.",
            lastContactAt: monthsAgo(3),
            closedPrice: 980_000,
            closedCurrency: "AED",
            commissionBps: 200,
            closedAt: monthsAgo(3),
          },
          {
            userId,
            name: "Omar Farouk",
            phone: "+971 54 555 0955",
            source: "PORTAL",
            stage: "CERRADO_GANADO",
            budgetMin: 850_000,
            budgetMax: 850_000,
            zone: "Al Barsha",
            interest: "Apartamento familiar.",
            lastContactAt: monthsAgo(4),
            closedPrice: 850_000,
            closedCurrency: "AED",
            commissionBps: 200,
            closedAt: monthsAgo(4),
          },
          {
            userId,
            name: "Lucía Fernández",
            phone: "+971 50 555 0966",
            source: "INSTAGRAM",
            stage: "CERRADO_GANADO",
            budgetMin: 2_100_000,
            budgetMax: 2_100_000,
            zone: "Downtown Dubai",
            interest: "Apartamento premium con vista al Burj.",
            lastContactAt: monthsAgo(5),
            closedPrice: 2_100_000,
            closedCurrency: "AED",
            commissionBps: 200,
            closedAt: monthsAgo(5),
          },
          {
            userId,
            name: "Daniel Okafor",
            phone: "+971 58 555 0977",
            source: "WHATSAPP",
            stage: "CERRADO_GANADO",
            budgetMin: 3_200_000,
            budgetMax: 3_200_000,
            zone: "Palm Jumeirah",
            interest: "Villa en la Palm.",
            lastContactAt: monthsAgo(6),
            closedPrice: 3_200_000,
            closedCurrency: "AED",
            commissionBps: 150,
            closedAt: monthsAgo(6),
          },
          {
            userId,
            name: "Priya Nair",
            phone: "+971 52 555 0988",
            source: "FACEBOOK",
            stage: "CERRADO_GANADO",
            budgetMin: 1_900_000,
            budgetMax: 1_900_000,
            zone: "Arabian Ranches",
            interest: "Townhouse familiar.",
            lastContactAt: monthsAgo(8),
            closedPrice: 1_900_000,
            closedCurrency: "AED",
            commissionBps: 200,
            closedAt: monthsAgo(8),
          },
          {
            userId,
            name: "Hassan Ali",
            phone: "+971 55 555 0999",
            source: "REFERIDO",
            stage: "CERRADO_GANADO",
            budgetMin: 2_400_000,
            budgetMax: 2_400_000,
            zone: "Jumeirah",
            interest: "Villa con jardín.",
            lastContactAt: monthsAgo(10),
            closedPrice: 2_400_000,
            closedCurrency: "AED",
            commissionBps: 200,
            closedAt: monthsAgo(10),
          },
          {
            userId,
            name: "Marta Ruiz",
            phone: "+971 50 555 0900",
            source: "INSTAGRAM",
            stage: "CERRADO_GANADO",
            budgetMin: 760_000,
            budgetMax: 760_000,
            zone: "Dubai Creek",
            interest: "Apartamento con vistas al creek.",
            lastContactAt: monthsAgo(11),
            closedPrice: 760_000,
            closedCurrency: "AED",
            commissionBps: 200,
            closedAt: monthsAgo(11),
          },
        ])
        .returning({ id: clients.id, name: clients.name });

      const byName = new Map(insertedClients.map((row) => [row.name, row.id]));

      await db.insert(properties).values([
        {
          userId,
          title: "Apartamento 2 hab · Dubai Marina",
          type: "APARTAMENTO",
          operation: "VENTA",
          status: "DISPONIBLE",
          price: 1_150_000,
          currency: "AED",
          zone: "Dubai Marina",
          address: "Marina Promenade, torre 2",
          bedrooms: 2,
          bathrooms: 2,
          areaM2: 105,
          notes: "Propietario acepta financiamiento. Disponible desde enero.",
        },
        {
          userId,
          title: "Townhouse · Arabian Ranches",
          type: "CASA",
          operation: "VENTA",
          status: "RESERVADA",
          price: 2_100_000,
          currency: "AED",
          zone: "Arabian Ranches",
          bedrooms: 3,
          bathrooms: 3,
          areaM2: 210,
          notes: "Reservada por José Manuel Pérez.",
        },
        {
          userId,
          title: "Estudio moderno · JLT",
          type: "APARTAMENTO",
          operation: "ALQUILER",
          status: "DISPONIBLE",
          price: 5_500,
          currency: "AED",
          zone: "JLT",
          bedrooms: 1,
          bathrooms: 1,
          areaM2: 42,
        },
        {
          userId,
          title: "Villa con piscina · Palm Jumeirah",
          type: "CASA",
          operation: "VENTA",
          status: "DISPONIBLE",
          price: 3_600_000,
          currency: "AED",
          zone: "Palm Jumeirah",
          bedrooms: 4,
          bathrooms: 4,
          areaM2: 420,
          notes: "Oferta de 3.200.000 AED en revisión.",
        },
        {
          userId,
          title: "Local comercial · Business Bay",
          type: "LOCAL",
          operation: "ALQUILER",
          status: "DISPONIBLE",
          price: 18_000,
          currency: "AED",
          zone: "Business Bay",
          bathrooms: 1,
          areaM2: 95,
          notes: "Ideal para cafetería. Alta circulación.",
        },
      ]);

      const maria = byName.get("María Fernanda López")!;
      const jose = byName.get("José Manuel Pérez")!;
      const carolina = byName.get("Carolina Núñez")!;
      const luis = byName.get("Luis Alberto Gómez")!;
      const ana = byName.get("Ana Sofía Ramírez")!;

      await db.insert(interactions).values([
        {
          userId,
          clientId: maria,
          type: "WHATSAPP",
          summary:
            "Le envié 3 opciones en Dubai Marina. Le gustó la de 2 hab con balcón; quiere verla el sábado.",
          occurredAt: daysFromNow(-2, 18),
        },
        {
          userId,
          clientId: maria,
          type: "LLAMADA",
          summary:
            "Primera llamada: busca financiamiento bancario y tiene 30% de inicial.",
          occurredAt: daysFromNow(-6, 10),
        },
        {
          userId,
          clientId: jose,
          type: "VISITA",
          summary:
            "Visitó el townhouse de Arabian Ranches con su esposa. Les encantó el jardín; piden reservar.",
          occurredAt: daysFromNow(-1, 16),
        },
        {
          userId,
          clientId: carolina,
          type: "MENSAJE",
          summary:
            "Escribió por TikTok preguntando por el estudio de JLT.",
          occurredAt: daysFromNow(-1, 20),
        },
        {
          userId,
          clientId: luis,
          type: "REUNION",
          summary:
            "Presenté la oferta de 3.200.000 AED al propietario de la villa. Quedó en responder.",
          occurredAt: daysFromNow(-3, 12),
        },
        {
          userId,
          clientId: ana,
          type: "LLAMADA",
          summary:
            "Referida por Rosa. Busca apartamento remodelado en Business Bay.",
          occurredAt: daysFromNow(-4, 10),
        },
      ]);

      await db.insert(tasks).values([
        {
          userId,
          clientId: maria,
          title: "Enviar opciones en Dubai Marina y confirmar visita del sábado",
          dueAt: daysFromNow(0, 10),
        },
        {
          userId,
          clientId: jose,
          title: "Confirmar cita para firma de reserva",
          dueAt: daysFromNow(1, 15),
        },
        {
          userId,
          clientId: carolina,
          title: "Llamar para calificar presupuesto y forma de pago",
          dueAt: daysFromNow(3, 11),
        },
        {
          userId,
          clientId: luis,
          title: "Hacer seguimiento a la oferta de la villa",
          dueAt: daysFromNow(2, 9),
        },
        {
          userId,
          title: "Publicar reel del estudio de JLT",
          dueAt: daysFromNow(2, 18),
        },
        {
          userId,
          clientId: ana,
          title: "Enviar ficha del apartamento de Business Bay",
          dueAt: daysFromNow(4, 17),
        },
      ]);
    }
  }

  return { userId };
}
