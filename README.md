# GOTHG Integrated Digital Community Platform
## GOTHG Church Incorporated · DBA: Grace of the Holy Garden Community

Official integrated digital platform for **GOTHG Church Incorporated** (DBA: **Grace of the Holy Garden Community**, Company Reg. No. **CN201503453**) — *Faith • Community • Innovation* · *Building a Better Tomorrow Together* · *A Church for a Greater Purpose*.

- **Contact Person**: `Bishop Orly Languisan`
- **Office Address**: `8 Mascap Road, Mascap, Rodriguez, Rizal, Philippines`
- **Mobile / WhatsApp**: `+63 916 336 0944`
- **Official Email**: `info@gothgchurchincorporated.com`

## Architecture Overview
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4
- **Backend**: Node.js, TypeScript, Express (`server.ts`, port 3000)
- **Database**: Server-side relational store (`node:sqlite` in `./data/gothg.db`) with PostgreSQL DDL migration (`migrations/001_initial_postgresql.sql`, `migrations/002_rebrand_and_contact_update.sql`)
- **Authentication & RBAC**: Scrypt password hashing, server-side session tokens, session revocation, MFA toggle, and 18-role permission matrix
- **GOTHG AI Innovation Network**: 6 AI innovation modules, 18 specialized agents (`AI-001` to `AI-018`), central AI Orchestrator, provider abstraction (`@google/genai` + OpenAI API support), and human approval queue
- **Compliance**: Aligned with Philippine Data Privacy Act of 2012 (RA 10173), immutable audit logs, private document vault with signed download URLs, and separation of duties for finance

## Quick Start (Staging / Development)
1. Copy `.env.example` to `.env` and set secrets (`GEMINI_API_KEY`, `AUTH_SECRET`, etc.).
2. Install dependencies: `npm install`
3. Run development server: `npm run dev`
4. On first visit, open **Member Portal** and claim the initial **Super Administrator** account.

## Regulatory Note
Company Reg. No. CN201503453 is reproduced as supplied. The Securities and Exchange Commission of the Philippines (SEC) is a regulatory authority and is not represented as an owner, partner, or endorser.
