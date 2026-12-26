# DevStash

A developer knowledge hub for snippets, commands, prompts, notes, files, images and links, all in one searchable place.

Built with Next.js (App Router), TypeScript, Prisma, Neon Postgres, Tailwind CSS v4, shadcn/ui, NextAuth v5, Cloudflare R2 and Stripe.

## Getting started

You need Node.js 22 and a PostgreSQL database on [Neon](https://neon.tech).

1. Install dependencies (this also generates the Prisma client):

   ```bash
   npm install
   ```

2. Copy the example environment file and fill it in:

   ```bash
   cp .env.example .env
   ```

   | Variables | Used for |
   | --- | --- |
   | `DATABASE_URL` | Neon connection string (required) |
   | `AUTH_SECRET` | Signing sessions (required; generate one with `npx auth secret`) |
   | `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET` | GitHub sign-in |
   | `APP_URL` | Links in emails |
   | `RESEND_API_KEY` | Verification and password reset emails |
   | `EMAIL_FROM` | Sender for those emails (optional; needs a domain verified in Resend, defaults to Resend's test sender) |
   | `EMAIL_VERIFICATION_ENABLED` | Set to `false` to skip email verification |
   | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limiting (off when unset) |
   | `R2_*` | File and image uploads |
   | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_MONTHLY`, `STRIPE_PRICE_ID_YEARLY` | Pro subscriptions (billing is off until all four are real values; setup notes are in `.env.example`) |
   | `STRIPE_PUBLISHABLE_KEY` | Not used yet, since checkout runs on Stripe's site |

3. Apply the migrations and seed the item types and a demo account:

   ```bash
   npx prisma migrate dev
   npm run db:seed
   ```

   The seed is required, because it creates the built-in item types. The demo account's sign-in details are in `prisma/seed.ts`.

4. Start the dev server and open [http://localhost:3000](http://localhost:3000):

   ```bash
   npm run dev
   ```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (also type-checks) |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run test` | Run the unit tests in watch mode |
| `npm run test:run` | Run the unit tests once |
| `npm run db:seed` | Seed the database (recreates the demo account) |
| `npm run db:test` | Check the database connection and seeded data |
| `npm run db:pro-user` | Create or reset a Pro test account (no Stripe needed) |
| `npm run db:cleanup-users` | List users other than the two test accounts; add `-- --confirm` to delete them |

## Deployment

The app is meant for Vercel. Set the environment variables there, and run `npx prisma migrate deploy` before the new version starts.

## Documentation

- [Project overview](context/project-overview.md): features, data model and roadmap
- [Coding standards](context/coding-standards.md)
- [Item types](docs/item-types.md)
