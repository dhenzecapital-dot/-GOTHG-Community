# Database Schema Documentation

The relational schema covers 45+ normalized tables with primary keys, foreign keys, indexes, and soft-deletion/audit columns. Both the runtime store (`src/server/db.ts`) and target PostgreSQL migration (`migrations/001_initial_postgresql.sql`) share identical table definitions:

- **Identity & RBAC**: `organizations`, `users`, `user_profiles`, `roles`, `permissions`, `role_permissions`, `user_roles`, `sessions`, `members`
- **Six Program Divisions**: `program_divisions`, `ministries`, `programs`, `program_milestones`, `program_activities`, `program_participants`
- **Events & Volunteers**: `events`, `event_registrations`, `volunteers`, `volunteer_assignments`, `volunteer_hours`
- **Education & Training**: `courses`, `course_enrollments`, `learning_materials`, `certificates`
- **Social & Community Outreach**: `beneficiaries`, `community_assistance_requests`, `prayer_requests`
- **Media & Communications**: `media_assets`, `announcements`, `notifications`, `contact_inquiries`
- **Finance, Funding & Partnerships**: `donation_campaigns`, `donors`, `donations`, `financial_records`, `funding_opportunities`, `funding_applications`, `partnerships`, `partnership_documents`
- **Private Vault & AI Network**: `documents`, `ai_agents`, `ai_tool_permissions`, `ai_agent_executions`, `ai_usage_records`
- **Governance & Roadmap**: `audit_logs`, `system_settings`, `roadmap_phases`, `release_gates`, `compliance_checklist`, `data_subject_requests`, `security_incidents`
