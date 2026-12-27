# Atelier Store

Next.js (App Router), TypeScript, Tailwind CSS, Better Auth, Drizzle ORM and Neon Postgres.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the values. `npm run build` needs them too.
3. `npm run db:migrate`, then `npm run db:seed` for the starting catalogue. The build reads
   products from the database, so migrate before building.
4. `npm run dev`, then open http://localhost:3000

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run lint` / `typecheck` | Static checks |
| `npm run db:generate` | Create SQL migrations from the schema |
| `npm run db:migrate` | Apply migrations |
| `npm run db:seed` | Add the starting catalogue; existing rows are kept |
| `npm run db:studio` | Browse the database |

## Structure

- `src/app` – routes, including the Better Auth handler at `api/auth/[...all]`
- `src/db` – Drizzle client, schema (products and categories) and seed script
- `src/lib/catalog.ts` – cached product queries
- `src/lib/campaigns.ts` – homepage campaign and collection images
- `src/lib/auth.ts` – Better Auth server config
- `src/lib/auth-client.ts` – Better Auth React client

## Before using auth

The schema has no auth tables and no sign-in methods are enabled, so `/api/auth/*` returns a
500 "schema mismatch" error until the Better Auth tables exist:

1. Configure sign-in methods in `src/lib/auth.ts`.
2. Run `npx auth@latest generate --config src/lib/auth.ts --output src/db/auth-schema.ts`.
   Keep the output out of `schema.ts`, which holds the product tables. Then add
   `export * from "./auth-schema";` to `src/db/schema.ts`.
3. Run `npm run db:generate`, then `npm run db:migrate`.
