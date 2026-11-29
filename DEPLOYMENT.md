# Deployment & Operations Guide

## Environments
- **Development**: `npm run dev` (Express + Vite middleware on port 3000)
- **Production Build**: `npm run build` followed by `NODE_ENV=production npm start` (`node server.ts`)

## Required Environment Variables
See `.env.example`:
- `GEMINI_API_KEY` or `OPENAI_API_KEY` (server-side AI provider secrets)
- `AUTH_SECRET` (recommended persistent HMAC secret for signed document URLs)
- `ADMIN_PASSCODE` (optional setup passcode required to claim the first Super Administrator)
- `DATABASE_URL` (PostgreSQL connection URL when deploying to external PostgreSQL)
- `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM_ADDRESS="info@gothgchurchincorporated.com"`, & `PAYMENT_GATEWAY_SECRET` (when enabling live email & online payments; ensure DNS SPF/DKIM verification is completed for `gothgchurchincorporated.com` before enabling live email delivery)

## Database Migration & Rollback
1. For fresh PostgreSQL instances, apply `migrations/001_initial_postgresql.sql` (`psql "$DATABASE_URL" -f migrations/001_initial_postgresql.sql`).
2. For existing PostgreSQL instances upgrading from an earlier release, take a verified snapshot and apply `migrations/002_rebrand_and_contact_update.sql` followed by `migrations/003_contact_info_revision.sql`.
3. Back up `./data/gothg.db` and `./data/vault/` daily before any staging/production upgrade.
4. Rollback: restore the previous build tag and database snapshot before restarting `server.ts`.

## Health Check
- `GET /api/health` returns `{ status: "ok", timestamp }`
- `GET /api/system/integrations` reports live configuration status of Database, AI, Email, and Payment providers.
