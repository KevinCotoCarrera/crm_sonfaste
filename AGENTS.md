<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Agent guide

`README.md` is the source of truth for setup and the rename checklist. This file
is the short version for coding agents.

## Commands

```bash
npm run dev          # next dev
npm run typecheck    # tsc --noEmit
npm test             # vitest run
npm run lint         # eslint
npm run db:generate  # drizzle-kit generate
npm run db:migrate   # drizzle-kit migrate
npm run db:push      # drizzle-kit push (dev only)
npm run db:seed      # seed the admin user
```

Run `typecheck`, `test` and `lint` before calling a task done.

## Architecture

```text
page / component
  → app/actions/*.ts        "use server", authorize → validate → DAL → revalidate
  → lib/validation/*.ts     Zod schemas
  → lib/permissions/*.ts    pure row-level checks
  → lib/dal/*.ts            the only place Drizzle is used
  → lib/db/index.ts         lazy Neon client
  → db/schema/*.ts          Drizzle tables + enums
```

## Non-negotiables

- Server Components by default; `"use client"` only for state/effects/browser APIs.
- Never import Drizzle into a component or page.
- Never trust form data: parse with a Zod schema.
- Scope every DAL query by `userId` (or an explicit allowed scope).
- Call `requireUser()` / `requireAdmin()` in actions and authenticated layouts.
- Return `runAction(...)` from mutations; throw `PublicError` for user-safe messages.
- Use design tokens (`bg-background`, `text-muted-foreground`, `bg-brand`, ...),
  not hard-coded colours.
- Keep `db/schema/index.ts` exporting every schema module.
- Add a Vitest case for new validation or pure logic.

## Environment

Copy `.env.example` to `.env.local`. `DATABASE_URL` and `BETTER_AUTH_SECRET`
are required. `db:seed` creates the admin account; sign-up is disabled.
