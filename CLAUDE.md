# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev          # http://localhost:3000
npm run build        # needs .env.local values, not just at runtime
npm run lint
npm run typecheck    # runs `next typegen` first; plain `tsc` can miss generated route types
npm run db:generate  # SQL migrations from src/db/schema.ts into ./drizzle
npm run db:migrate   # applies migrations to DATABASE_URL
npm run db:seed      # starting catalogue; keeps existing rows, so safe to rerun
npm run db:studio
npm run auth:role -- person@example.com  # shows the account and its id, changes nothing
npm run auth:role -- <user-id> admin     # or `user`; also signs the account out
```

No test runner is configured.

Copy `.env.example` to `.env.local` and set `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `CRON_SECRET`. For local webhooks, run `stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired --forward-to localhost:3000/api/stripe/webhook`. `drizzle.config.ts` loads env files through `@next/env`, so drizzle-kit uses the same `.env.local` as Next.js.

## Architecture

Next.js 16 App Router, React 19, Tailwind CSS 4, Better Auth, and Drizzle ORM on Neon Postgres. The storefront pages are backed by the database. Customers sign in with email and password; `/account` needs a session and `/admin` needs the admin role. Storefront pages live in `src/app/(store)`, whose layout has the header and footer; `src/app/admin` has its own.

- **Request path for auth:** `src/app/api/auth/[...all]/route.ts` → `auth` (`src/lib/auth.ts`) → Drizzle adapter → `db` (`src/db/index.ts`). Client components use `authClient` from `src/lib/auth-client.ts`; server code uses `auth`.
- **One schema file for everything:** `src/db/schema.ts` feeds the `db` client, the Better Auth adapter and drizzle-kit. Better Auth's tables must be exported from it. It is also loaded outside Next.js (drizzle-kit, the seed script), so use relative imports there, not `@/`.
- **`src/db/index.ts` throws on import if `DATABASE_URL` is unset**, and `auth.ts` imports it, which is why builds need the env vars.
- **The database driver is `drizzle-orm/neon-http`, which has no interactive transactions:** `db.transaction()` throws. Use `db.batch()`, or switch to a different driver if a flow needs real transactions.

### Auth conventions

- Read the session on the server only through `src/lib/session.ts`. Every protected page, Server Action and route handler must call `requireUser` or `requireAdmin` itself: `src/proxy.ts` only checks that a cookie exists, and layouts don't run again on navigation.
- Call them inside `<Suspense>`, and keep anything private inside the component that calls them. The page shell is sent before the check, so a redirect or not-found from it has status 200.
- Sign in, sign up and sign out through `authClient`, followed by a full page load. Direct `auth.api` calls skip rate limiting, and client navigation keeps private pages in memory.
- The role is never accepted from a request. Change it only with `npm run auth:role`, by user id.
- Sessions are renewed by `useSession` in `src/components/account-link.tsx`, and in `session-renewal.tsx` for admin, because Server Components can't write cookies.
- Emails are not verified, so never grant access or link orders by email address alone. There is no password reset yet.
- After changing tables or fields in `src/lib/auth.ts`, run `npx auth@<installed better-auth version> generate --config src/lib/auth.ts --output src/db/auth-schema.ts`, then `db:generate` and `db:migrate`. Do not edit `auth-schema.ts` by hand.

### Database conventions

- Read products only through `src/lib/catalog.ts`, except in the cart and admin (below). Every query there uses `use cache`, `cacheLife("minutes")` and `cacheTag("products")`; code that changes products must invalidate that tag. For stock, use `revalidateTag("products", { expire: 0 })`: the `"max"` profile shows the old stock to the next visitor. Admin actions use `updateTag("products")`, which only works in Server Actions.
- Products are archived (`isActive`), never deleted. Everything the storefront reads or sells must exclude archived ones.
- `products.stock` is units available to sell, not units on the shelf: orders have already taken theirs.
- Cached stock can be out of date. Anything that sells or reserves stock must read and update it directly in the database.
- Money is integer euro cents (`priceCents`). Display it with `formatPrice` from `src/lib/product.ts`.
- Stock is a column on `products`, and photos are JSON on the product row. Both are deliberate while there are no variants; do not split them into tables without a need.
- Homepage rows are curated, not categories: `homeSection` picks the row and `sortOrder` the position.
- Change the schema through `db:generate` and `db:migrate`, and never edit a migration that has been applied. Migrate before building, because the build reads products.

### Cart conventions

- The cart is an httpOnly cookie of product ids and quantities, with no table. It belongs to the browser, not the account. The code says "cart"; customers see "bag" (`/bag`).
- Read it through `getCart` and change it through `src/lib/cart-actions.ts`. `src/lib/cart.ts` reads prices and stock uncached, and limits quantities to stock on every read.
- Never take a price, stock level or total from the browser. Action arguments and the cookie are untrusted.
- A cart does not reserve stock. Checkout does, in `createOrder`.

### Checkout and order conventions

- Flow: `startCheckout` (`src/lib/checkout-actions.ts`) creates a `pending` order and takes its stock, then sends the customer to Stripe-hosted Checkout. Prices go to Stripe inline from our database; there are no Stripe products to keep in sync.
- Take stock with `stock = stock - n` in the same `db.batch()` as the order. The `products_stock_check` constraint undoes the whole batch if there is too little; a `where stock >= n` would not.
- Only `syncOrder` in `src/lib/orders.ts` applies payment results (except `approveReviewedOrder`, below), always from a session retrieved from Stripe. Never trust the return URL or a webhook's payload. It must stay safe to run repeatedly and concurrently, so give every status update a condition on the current status.
- `pending` and `processing` orders hold stock. Return it only through `release`, and only when Stripe can no longer take the payment. It sets `stockReturnedAt` in the same statement.
- `review` means Stripe took money that doesn't match the order. Nothing leaves that status automatically. An admin can approve it to `paid` through `approveReviewedOrder`, which takes the stock again if it had been returned.
- `/api/cron/orders` catches up on missed webhooks and is scheduled in `vercel.json`: daily, the most Vercel's Hobby plan allows.
- Refunds and disputes are not synced yet: a refunded order still says `paid`.

### Admin conventions

- Admin reads and actions live in `src/lib/admin-*.ts`. Reads are uncached, and every read and action calls `requireAdmin` itself, outside any `try`.
- Give admin pages no title and don't add `admin/not-found.tsx`: both would reveal the area to non-admins.
- The product form must never include stock, because saving it would undo sales. Change stock only through `adjustStock`, which adds or removes units and is not safe to repeat.
- Slugs are fixed after creation. Photo URLs go through `normalizePhotoUrl`, which gives the one form `next.config.ts` allows.
- Shipping is separate from `paymentStatus`. Edits that don't change the payment must leave the order's `updatedAt` alone: `syncOverdueOrders` uses it to find stuck payments.

### Next.js config that changes how code is written

- `cacheComponents: true`: data fetching is dynamic by default, and caching is opt-in with `use cache`, `cacheLife` and `cacheTag`. Do not export `runtime` from route segments. Client-side navigation hides previous routes instead of unmounting them, so component state persists.
- `partialPrefetching: true`: links prefetch only a route's shared App Shell; content that depends on `params` or `searchParams` resolves after navigation unless the link sets `prefetch={true}`.
- Tailwind runs through the `@tailwindcss/turbopack` loader rule in `next.config.ts`. There is no PostCSS or Tailwind config file; theme tokens live in the `@theme` block of `src/app/globals.css`.

### Design system

`src/app/globals.css` holds the tokens and the custom utilities (`container-*`, `grid-products`, `grid-split`, `rail`, `stage`, `media-frame`, `media-scrim`, `header-bar`, `tabs`, `btn` + variant, `link`, `link-quiet`). Use these before adding new ones.

- Monochrome, light theme only: photography supplies the color. Images are square-cornered, controls use `rounded-control` (2px), and there are no shadows; separate content with space or a hairline (`border-t`).
- Use the semantic type sizes (`text-display`, `text-title`, `text-heading`, `text-body`, `text-caption`, `text-micro`, `text-label uppercase`). They set line height, and weight where it matters. Headings are deliberately small; do not scale them up for emphasis.
- `gutter`, `section` and `stack` spacing is fluid, so avoid adding breakpoint overrides to it. Text inside a product tile uses `px-inset`.
