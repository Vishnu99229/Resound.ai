# Resound.ai

Resound.ai is a multi-tenant SaaS foundation for outbound sales automation. In later phases it will connect CRMs and email-sending tools, classify replies with AI, collect explicit consent, and use voice AI to qualify leads and book meetings back into the client's CRM. Phase 0 only establishes authentication, organizations, database sync, and an empty dashboard.

## Prerequisites

- Node.js 20 LTS
- pnpm 9+
- Supabase account
- Clerk account
- Railway account
- GitHub account

## Setup

1. Clone the repo and install dependencies:

   ```bash
   git clone <repo-url> resound
   cd resound
   pnpm install
   ```

2. Create a Supabase project in the Mumbai region (`ap-south-1`). Copy:

   - `DATABASE_URL`: Supabase pooler/Supavisor URL in transaction mode, port `6543`
   - `DIRECT_URL`: direct Postgres URL, port `5432`, used for migrations only

3. Create a Clerk app. Enable Organizations, disable personal accounts, and configure email-only sign-in (default Clerk styling). Require an organization. Copy the publishable key and secret key.

4. Copy the environment template and fill in values:

   ```bash
   cp .env.example .env.local
   ```

5. Run database migrations:

   ```bash
   pnpm db:migrate
   ```

6. Start local development and visit [http://localhost:3000](http://localhost:3000):

   ```bash
   pnpm dev
   ```

## Common Scripts

- `pnpm dev`: run the Turborepo dev pipeline
- `pnpm db:generate`: generate Drizzle migrations
- `pnpm db:migrate`: apply Drizzle migrations
- `pnpm db:studio`: open Drizzle Studio
- `pnpm lint`: run ESLint
- `pnpm typecheck`: run TypeScript checks
- `pnpm build`: build all apps and packages

The root `.npmrc` hoists `nanoid` so PostCSS resolves correctly under pnpm with Next.js and Tailwind. `pnpm build` (including CI) does not require Clerk env vars locally because `app/layout.tsx` uses dynamic rendering — set real keys before `pnpm dev` or production anyway.

## Deployment

1. Push the repo to a private GitHub repository named `resound` under your GitHub account.
2. Create a Railway project in the Singapore region (`asia-southeast1`) and link the GitHub repo. Phase 0 uses Railway’s generated `*.up.railway.app` URL; custom domains can be configured later.
3. Configure Railway:

   - Build command: `pnpm install --frozen-lockfile && pnpm --filter web build`
   - Start command: `pnpm --filter web start`

4. Add the same environment variables from `.env.example` to Railway.
5. After the first deploy, copy the Railway production URL.
6. In Clerk, add a webhook endpoint using your Railway deploy URL (`https://<something>.up.railway.app` in Phase 0) at `https://<railway-url>/api/webhooks/clerk` for:

   - `user.created`
   - `user.updated`
   - `user.deleted`
   - `organization.created`
   - `organization.updated`
   - `organization.deleted`
   - `organizationMembership.created`
   - `organizationMembership.deleted`

7. Copy the Clerk webhook secret into Railway as `CLERK_WEBHOOK_SECRET`.

## Phase 0 Scope

Done in Phase 0:

- pnpm/Turborepo monorepo
- Next.js 15 App Router app
- Clerk sign-in, sign-up, organization creation, and authenticated dashboard shell
- Supabase Postgres schema via Drizzle
- Clerk webhook sync into `users`, `organizations`, and `organization_members`
- tRPC v11 with org-aware procedures
- Railway deployment configuration
- PR CI for typecheck, lint, and build

Intentionally not included:

- CRM, ESP, voice, or calendar connectors
- Email sending, validation, or deliverability checks
- Reply detection or LLM classification
- Voice AI calls or Cal.com booking
- Billing, pricing, or subscriptions
- Marketing pages beyond the basic landing page
- Transactional email outside Clerk
- Analytics, Sentry, or error tracking
- Vitest or any tests
- Custom design beyond shadcn defaults
- Mobile-app-specific layouts
