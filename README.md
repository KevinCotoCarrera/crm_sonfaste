# Sonfaste

CRM inmobiliario privado para una agente que recibe clientes por Instagram,
TikTok, Facebook y WhatsApp. Gestiona contactos, pipeline, propiedades,
historial de conversaciones y recordatorios de seguimiento.

Construido sobre el stack compartido de `_template` (Next.js 16 App Router,
Better Auth, Drizzle + Neon, Tailwind v4, Zod, Vitest).

## Qué incluye

- **Resumen**: «Qué hacer hoy» con lo vencido y lo pendiente, KPIs de clientes
  activos/nuevos/visitas/cierres, comisiones del mes, pipeline y próximos
  recordatorios.
- **Monedas**: el dirham de EAU (AED) es la base; USD y EUR se convierten con las tasas
  que ella escribe en Ajustes. El selector del encabezado cambia la moneda de
  visualización al instante (AED/USD/EUR).
- **Avisos**: campana en el encabezado con seguimientos y tareas de hoy,
  resaltando lo vencido.
- **Clientes**: búsqueda por nombre/teléfono/zona, filtros por etapa y origen,
  alta y edición en diálogo, ficha individual con WhatsApp directo.
- **Ficha de cliente**: historial de contacto (llamada, WhatsApp, visita,
  reunión, nota), cambio de etapa, datos, presupuesto y recordatorios.
- **Pipeline**: tablero por etapas con **arrastrar y soltar** entre columnas;
  al hacer clic en una tarjeta se abre un popup con el detalle, contacto y
  cambio de etapa. Incluye listas de ganados/perdidos.
- **Propiedades**: inventario con tipo, operación, precio, habitaciones, área,
  estado y enlace al anuncio; filtros y KPIs de valor.
- **Agenda**: dos vistas con tabs — **calendario mensual** (navegable) y
  **lista** agrupada en vencidas, hoy, próximos 7 días y más adelante; marcar
  como hechas o eliminar.
- **Cierres y comisiones**: precio final, moneda, comisión (%) y fecha en la
  ficha del cliente; el resumen calcula la comisión del mes en la moneda
  elegida.
- **Ajustes**: perfil y cambio de contraseña.
- Interfaz completa en español, modo claro/oscuro, diseño responsive.

## Stack

| Capa        | Elección                                                         |
| ----------- | ---------------------------------------------------------------- |
| Framework   | Next.js 16 App Router, React 19, TypeScript strict               |
| Estilos     | Tailwind CSS v4 + shadcn/ui + lucide-react                       |
| Base datos  | Neon PostgreSQL                                                  |
| ORM         | Drizzle ORM + Drizzle Kit                                        |
| Auth        | Better Auth (email + contraseña, registro desactivado)           |
| Validación  | Zod v4                                                           |
| Tests       | Vitest                                                           |

## Arranque

```bash
npm install
cp .env.example .env.local   # DATABASE_URL + BETTER_AUTH_SECRET
openssl rand -base64 32      # valor para BETTER_AUTH_SECRET

npm run db:push              # crea las tablas
npm run db:seed -- --demo    # cuenta admin + datos de ejemplo
npm run dev
```

Entra en `/login` con `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
`--demo` es idempotente: si ya hay clientes, no duplica nada.

## Monedas

El dirham de EAU (AED) es la moneda central. En **Ajustes → Monedas** se
configura cuántos AED vale 1 USD y 1 EUR; el selector del encabezado decide en
qué moneda se muestran todos los importes. Las propiedades guardan su propio
precio y moneda, y se convierten al mostrarse. Los presupuestos de clientes se
guardan en AED.

## Arquitectura

```text
page / component
  → app/actions/*.ts        "use server": autoriza → valida → DAL → revalidate
  → lib/validation/*.ts     esquemas Zod
  → lib/permissions/*.ts    comprobaciones puras por fila
  → lib/dal/*.ts            único lugar que usa Drizzle
  → lib/db/index.ts         cliente Neon perezoso
  → db/schema/*.ts          tablas y enums Drizzle
```

Modelo de datos (`db/schema/`):

- `clients` — nombre, teléfono, email, origen, etapa, presupuesto, zona,
  interés, notas, último contacto y próximo seguimiento.
- `properties` — título, tipo, operación, estado, precio, moneda, zona,
  dirección, habitaciones, baños, área, enlace, notas.
- `interactions` — historial por cliente (tipo, resumen, fecha).
- `tasks` — recordatorios, opcionalmente ligados a un cliente.

Todas las filas llevan `userId`; cada consulta del DAL se filtra por ese
usuario.

## Comandos

```bash
npm run dev          # desarrollo
npm run build        # producción
npm run typecheck    # tsc --noEmit
npm test             # vitest
npm run lint         # eslint
npm run db:push      # aplicar esquema (solo desarrollo)
npm run db:seed -- --demo
```
