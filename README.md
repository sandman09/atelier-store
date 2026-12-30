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
| `npm run auth:role -- <email>` | Show an account and its id |
| `npm run auth:role -- <user-id> <user\|admin>` | Grant or remove admin access |

## Structure

- `src/app` – routes, including the Better Auth handler at `api/auth/[...all]`
- `src/db` – Drizzle client, schema (products, categories, orders and auth tables), seed and role scripts
- `src/lib/catalog.ts` – cached product queries
- `src/lib/admin-*.ts` – admin queries and actions for products, stock and orders
- `src/lib/campaigns.ts` – homepage campaign and collection images
- `src/lib/auth.ts` – Better Auth server config
- `src/lib/auth-client.ts` – Better Auth React client
- `src/lib/session.ts` – session and role checks for protected pages
- `src/proxy.ts` – sends signed-out visitors from `/account` and `/admin` to sign in

## Accounts

Customers sign up at `/sign-up` and sign in at `/sign-in` with an email and password. To create an
admin, sign up first, run `npm run auth:role -- person@example.com` to find the account's id, then run
`npm run auth:role -- <user-id> admin` and sign in again.

Emails are not verified and there is no password reset yet.
