# Security & Privacy Governance (RA 10173 Aligned)

## Core Security Controls
- **Passwords**: Hashed with `crypto.scryptSync` and unique 16-byte salts; verified with `crypto.timingSafeEqual`.
- **Sessions**: Cryptographically random 32-byte tokens stored as SHA-256 hashes in `sessions`; revocable per session. Supports `Authorization: Bearer` in-memory tokens and `HttpOnly` cookies.
- **RBAC Enforcement**: All permissions across the 18 roles are enforced server-side via `requirePermission(...)`.
- **Separation of Duties**: Donation verifiers cannot verify transactions they themselves recorded when multiple finance verifiers exist.
- **Private Document Vault**: Files are stored outside webroot (`STORAGE_ROOT`), validated for MIME type and 10 MB limit, checked against path traversal, hashed (SHA-256), and served exclusively through 5-minute HMAC-signed download URLs.
- **AI Safety**: Prohibited autonomous patterns (money transfer, grant approval, role alteration, bulk deletion) are blocked; sensitive agent actions queue for human approval.
- **Philippine Data Privacy Act (RA 10173)**: Explicit consent capture, purpose limitation, Data Subject Request (DSR) workflow, compliance checklist, and security incident register.
