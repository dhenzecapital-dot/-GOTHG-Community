-- GOTHG Church Incorporated (DBA: Grace of the Holy Garden Community)
-- Target PostgreSQL Production Schema Migration (001_initial_postgresql.sql)
-- Note: Runtime currently uses local node:sqlite relational store when DATABASE_URL is not configured.

CREATE TABLE IF NOT EXISTS organizations (
  id SERIAL PRIMARY KEY,
  legal_name TEXT NOT NULL,
  operating_name TEXT NOT NULL,
  reg_number TEXT NOT NULL UNIQUE,
  tagline TEXT NOT NULL,
  promise TEXT NOT NULL,
  contact_person TEXT NOT NULL DEFAULT 'Bishop Orly Languisan',
  office_address TEXT NOT NULL DEFAULT '8 Mascap Road, Mascap, Rodriguez, Rizal, Philippines',
  contact_email TEXT NOT NULL DEFAULT 'info@gothgchurchincorporated.com',
  mobile_phone TEXT NOT NULL DEFAULT '+63 916 336 0944',
  whatsapp_number TEXT NOT NULL DEFAULT '+63 916 336 0944',
  mission TEXT NOT NULL,
  vision TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  full_name TEXT NOT NULL,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verification_token_hash TEXT,
  password_reset_token_hash TEXT,
  password_reset_expires_at TIMESTAMPTZ,
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_secret TEXT,
  privacy_consent_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'Active',
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS user_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  phone TEXT,
  address TEXT,
  city TEXT,
  emergency_contact TEXT,
  bio TEXT,
  skills TEXT,
  availability TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  rank INTEGER NOT NULL DEFAULT 10,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS permissions (
  id SERIAL PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  category TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE IF NOT EXISTS user_roles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  assigned_by INTEGER REFERENCES users(id),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, role_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  user_agent TEXT,
  ip_address TEXT,
  mfa_verified BOOLEAN NOT NULL DEFAULT TRUE,
  last_reauthenticated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS members (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  member_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  membership_status TEXT NOT NULL DEFAULT 'Active',
  ministry_affiliation TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS program_divisions (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  description TEXT NOT NULL,
  safeguard_note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ministries (
  id SERIAL PRIMARY KEY,
  division_id INTEGER NOT NULL DEFAULT 1 REFERENCES program_divisions(id),
  name TEXT NOT NULL,
  schedule TEXT NOT NULL,
  location TEXT NOT NULL,
  leader_name TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS programs (
  id SERIAL PRIMARY KEY,
  program_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  division_id INTEGER NOT NULL REFERENCES program_divisions(id),
  description TEXT NOT NULL,
  objectives TEXT NOT NULL,
  target_beneficiaries TEXT NOT NULL,
  coordinator_user_id INTEGER REFERENCES users(id),
  coordinator_name TEXT NOT NULL,
  budget_php NUMERIC(14, 2) NOT NULL DEFAULT 0,
  funding_source TEXT NOT NULL DEFAULT 'General Stewardship',
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'Draft',
  approved_by INTEGER REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  performance_indicator TEXT,
  impact_summary TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS program_milestones (
  id SERIAL PRIMARY KEY,
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'Pending',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS program_activities (
  id SERIAL PRIMARY KEY,
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  activity_date DATE NOT NULL,
  location TEXT,
  status TEXT NOT NULL DEFAULT 'Scheduled',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS program_participants (
  id SERIAL PRIMARY KEY,
  program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  participant_name TEXT NOT NULL,
  participant_email TEXT NOT NULL,
  role_in_program TEXT NOT NULL DEFAULT 'Participant',
  status TEXT NOT NULL DEFAULT 'Registered',
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (program_id, participant_email)
);

CREATE TABLE IF NOT EXISTS events (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  division_id INTEGER NOT NULL REFERENCES program_divisions(id),
  program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
  event_date DATE NOT NULL,
  start_time TEXT NOT NULL,
  location TEXT NOT NULL,
  description TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 100,
  status TEXT NOT NULL DEFAULT 'Scheduled',
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_registrations (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  attendee_name TEXT NOT NULL,
  attendee_email TEXT NOT NULL,
  attendance_status TEXT NOT NULL DEFAULT 'Registered',
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_id, attendee_email)
);

CREATE TABLE IF NOT EXISTS volunteers (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  skills TEXT NOT NULL,
  availability TEXT NOT NULL,
  preferred_division_id INTEGER REFERENCES program_divisions(id),
  status TEXT NOT NULL DEFAULT 'Active',
  training_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS volunteer_assignments (
  id SERIAL PRIMARY KEY,
  volunteer_id INTEGER NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
  event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
  program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
  role_title TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Assigned',
  assigned_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS volunteer_hours (
  id SERIAL PRIMARY KEY,
  volunteer_id INTEGER NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
  program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
  activity_date DATE NOT NULL,
  hours NUMERIC(6, 2) NOT NULL,
  notes TEXT,
  verified_by INTEGER REFERENCES users(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS courses (
  id SERIAL PRIMARY KEY,
  course_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  instructor_name TEXT NOT NULL,
  schedule TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open',
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS course_enrollments (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  progress_percent INTEGER NOT NULL DEFAULT 0,
  scholarship_requested BOOLEAN NOT NULL DEFAULT FALSE,
  scholarship_status TEXT NOT NULL DEFAULT 'None',
  status TEXT NOT NULL DEFAULT 'Enrolled',
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (course_id, student_email)
);

CREATE TABLE IF NOT EXISTS learning_materials (
  id SERIAL PRIMARY KEY,
  course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  material_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  document_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certificates (
  id SERIAL PRIMARY KEY,
  certificate_code TEXT NOT NULL UNIQUE,
  course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  recipient_name TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  title TEXT NOT NULL,
  issued_by INTEGER NOT NULL REFERENCES users(id),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS beneficiaries (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  beneficiary_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  contact_info TEXT,
  household_size INTEGER NOT NULL DEFAULT 1,
  needs_category TEXT NOT NULL,
  consent_recorded BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS community_assistance_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  beneficiary_id INTEGER REFERENCES beneficiaries(id) ON DELETE SET NULL,
  division_id INTEGER NOT NULL DEFAULT 2 REFERENCES program_divisions(id),
  requester_name TEXT NOT NULL,
  requester_email TEXT NOT NULL,
  request_type TEXT NOT NULL,
  details TEXT NOT NULL,
  is_confidential BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'Submitted',
  reviewed_by INTEGER REFERENCES users(id),
  resolution_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donation_campaigns (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  division_id INTEGER REFERENCES program_divisions(id),
  category TEXT NOT NULL,
  goal_amount_php NUMERIC(14, 2) NOT NULL DEFAULT 0,
  is_restricted BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donors (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  donor_type TEXT NOT NULL DEFAULT 'Individual',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS donations (
  id SERIAL PRIMARY KEY,
  receipt_number TEXT UNIQUE,
  donor_id INTEGER REFERENCES donors(id) ON DELETE SET NULL,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  campaign_id INTEGER REFERENCES donation_campaigns(id) ON DELETE SET NULL,
  donor_name TEXT NOT NULL,
  donor_email TEXT NOT NULL,
  amount_php NUMERIC(14, 2) NOT NULL,
  category TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  reference_code TEXT NOT NULL,
  is_restricted BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'Pending Verification',
  recorded_by INTEGER REFERENCES users(id),
  verified_by INTEGER REFERENCES users(id),
  verified_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS financial_records (
  id SERIAL PRIMARY KEY,
  record_type TEXT NOT NULL,
  category TEXT NOT NULL,
  program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
  amount_php NUMERIC(14, 2) NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending Approval',
  recorded_by INTEGER NOT NULL REFERENCES users(id),
  approved_by INTEGER REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS funding_opportunities (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  funder_name TEXT NOT NULL,
  division_id INTEGER REFERENCES program_divisions(id),
  potential_amount_php NUMERIC(14, 2) NOT NULL DEFAULT 0,
  deadline DATE,
  eligibility_notes TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Identified',
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS funding_applications (
  id SERIAL PRIMARY KEY,
  opportunity_id INTEGER NOT NULL REFERENCES funding_opportunities(id) ON DELETE CASCADE,
  program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
  requested_amount_php NUMERIC(14, 2) NOT NULL DEFAULT 0,
  approved_amount_php NUMERIC(14, 2) NOT NULL DEFAULT 0,
  received_amount_php NUMERIC(14, 2) NOT NULL DEFAULT 0,
  stage TEXT NOT NULL DEFAULT 'Under Assessment',
  reporting_deadline DATE,
  deliverable_notes TEXT,
  submitted_by INTEGER REFERENCES users(id),
  approved_by INTEGER REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partnerships (
  id SERIAL PRIMARY KEY,
  organization_name TEXT NOT NULL,
  partner_type TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  division_id INTEGER REFERENCES program_divisions(id),
  due_diligence_status TEXT NOT NULL DEFAULT 'Pending Review',
  moa_status TEXT NOT NULL DEFAULT 'Draft',
  status TEXT NOT NULL DEFAULT 'Prospective',
  notes TEXT,
  created_by INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS partnership_documents (
  id SERIAL PRIMARY KEY,
  partnership_id INTEGER NOT NULL REFERENCES partnerships(id) ON DELETE CASCADE,
  document_id INTEGER NOT NULL,
  doc_type TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_assets (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  asset_type TEXT NOT NULL,
  summary TEXT NOT NULL,
  division_id INTEGER NOT NULL DEFAULT 5 REFERENCES program_divisions(id),
  status TEXT NOT NULL DEFAULT 'Pending Approval',
  created_by INTEGER REFERENCES users(id),
  approved_by INTEGER REFERENCES users(id),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS announcements (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  division_id INTEGER NOT NULL DEFAULT 5 REFERENCES program_divisions(id),
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'Pending Approval',
  created_by INTEGER REFERENCES users(id),
  approved_by INTEGER REFERENCES users(id),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS prayer_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  requester_name TEXT NOT NULL,
  requester_email TEXT,
  request_category TEXT NOT NULL DEFAULT 'Prayer Request',
  content TEXT NOT NULL,
  is_private BOOLEAN NOT NULL DEFAULT TRUE,
  status TEXT NOT NULL DEFAULT 'Received',
  assigned_pastor_id INTEGER REFERENCES users(id),
  pastoral_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  channel TEXT NOT NULL DEFAULT 'in_app',
  delivery_status TEXT NOT NULL DEFAULT 'Delivered',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS documents (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  division_id INTEGER REFERENCES program_divisions(id),
  original_filename TEXT NOT NULL,
  stored_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  checksum_sha256 TEXT NOT NULL,
  uploaded_by INTEGER NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_agents (
  id SERIAL PRIMARY KEY,
  agent_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  assistant_group TEXT NOT NULL,
  division_id INTEGER NOT NULL REFERENCES program_divisions(id),
  description TEXT NOT NULL,
  authorized_roles_json JSONB NOT NULL,
  available_tools_json JSONB NOT NULL,
  approved_data_sources_json JSONB NOT NULL,
  execution_status TEXT NOT NULL DEFAULT 'Active',
  daily_limit INTEGER NOT NULL DEFAULT 40,
  requires_human_approval BOOLEAN NOT NULL DEFAULT TRUE,
  prompt_version TEXT NOT NULL DEFAULT 'v1.0',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_tool_permissions (
  id SERIAL PRIMARY KEY,
  agent_code TEXT NOT NULL REFERENCES ai_agents(agent_code) ON DELETE CASCADE,
  tool_name TEXT NOT NULL,
  is_read_only BOOLEAN NOT NULL DEFAULT TRUE,
  requires_approval BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (agent_code, tool_name)
);

CREATE TABLE IF NOT EXISTS ai_agent_executions (
  id SERIAL PRIMARY KEY,
  agent_code TEXT NOT NULL REFERENCES ai_agents(agent_code),
  user_id INTEGER NOT NULL REFERENCES users(id),
  division_id INTEGER NOT NULL REFERENCES program_divisions(id),
  prompt_summary TEXT NOT NULL,
  response_text TEXT,
  provider TEXT NOT NULL,
  model_name TEXT NOT NULL,
  validation_status TEXT NOT NULL DEFAULT 'Passed',
  approval_status TEXT NOT NULL DEFAULT 'Not Required',
  approved_by INTEGER REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  approval_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_usage_records (
  id SERIAL PRIMARY KEY,
  execution_id INTEGER NOT NULL REFERENCES ai_agent_executions(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  agent_code TEXT NOT NULL,
  provider TEXT NOT NULL,
  model_name TEXT NOT NULL,
  estimated_tokens INTEGER NOT NULL DEFAULT 0,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Success',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  approval_status TEXT,
  evidence_json JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  is_secret BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by INTEGER REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
