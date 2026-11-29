# Testing & Release Gate Verification

## Automated Checks
- **TypeScript Static Verification**: `npm run lint` (`tsc --noEmit`)
- **Production Bundle Verification**: `npm run build` (`vite build`)
- **Runtime Server Verification**: `node server.ts` and `GET /api/health` + `GET /api/public/summary` + RBAC unauthenticated rejection (`401` on `/api/admin/dashboard`)

## Release Gates (1–7)
Tracked live in the Administration Portal under **12-Phase Roadmap & Reports**:
1. Existing functionality verified
2. Database migrations reviewed and tested
3. Authentication and RBAC verified
4. Privacy and security testing completed
5. AI agent permissions and human approvals verified
6. Backup and recovery verified
7. Authorized production acceptance
