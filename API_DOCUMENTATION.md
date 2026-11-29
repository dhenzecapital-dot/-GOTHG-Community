# API Documentation

All endpoints are served under `/api/*` by Express (`src/server/routes.ts`). Protected endpoints require a valid session cookie or `Authorization: Bearer <token>` header and enforce server-side permissions.

## Authentication & Sessions
- `GET /api/auth/bootstrap-status` — Checks whether Super Admin has been claimed
- `POST /api/auth/claim-super-admin` — One-time initial Super Admin bootstrap
- `POST /api/auth/register` — Public registration with RA 10173 consent
- `POST /api/auth/login` / `POST /api/auth/logout` / `GET /api/auth/me`
- `POST /api/auth/verify-email` / `POST /api/auth/forgot-password` / `POST /api/auth/reset-password`
- `GET /api/auth/sessions` / `POST /api/auth/sessions/:id/revoke` / `POST /api/auth/mfa` / `POST /api/auth/reauthenticate`

## Public Endpoints
- `GET /api/public/summary`, `/programs`, `/events`, `/courses`, `/ministries`, `/announcements`, `/campaigns`, `/partnerships`, `/funding`, `/resources`
- `POST /api/public/contact`, `/api/public/privacy-request`, `/api/public/volunteer-register`, `/api/prayer-requests`, `/api/assistance-requests`, `/api/donations`

## Operations, AI, Vault & Governance
- `GET /api/member/dashboard`, `PUT /api/member/profile`
- `GET /api/admin/dashboard`, `POST /api/admin/seed-starter-programs`
- `GET/POST /api/programs`, `PATCH /api/programs/:id/status`
- `POST /api/events`, `/api/events/:id/register`, `/api/volunteers/hours`, `/api/volunteers/hours/:id/verify`
- `POST /api/courses`, `/api/courses/:id/enroll`, `/api/certificates`
- `GET /api/finance/ledger`, `POST /api/donations/:id/verify`, `POST /api/campaigns`
- `GET /api/funding/command-center`, `POST /api/funding/opportunities`, `/api/funding/applications`, `/api/partnerships`
- `GET /api/ai/agents`, `POST /api/ai/orchestrate`, `GET /api/ai/executions`, `POST /api/ai/executions/:id/decide`
- `GET/POST /api/documents`, `POST /api/documents/:id/sign`, `GET /api/documents/:id/download`
- `GET /api/admin/users`, `PUT /api/admin/users/:id/roles`, `GET /api/admin/audit-logs`, `GET /api/admin/roadmap`, `GET /api/reports/export`
