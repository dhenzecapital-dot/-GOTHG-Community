import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  AI_AGENTS_CATALOG,
  COMPLIANCE_CHECKLIST_SEED,
  DEFAULT_ROLE_PERMISSIONS,
  ORG_INFO,
  PERMISSIONS_CATALOG,
  PROGRAM_DIVISIONS,
  RELEASE_GATES_SEED,
  ROADMAP_PHASES_SEED,
  ROLES_CATALOG,
} from '../shared/constants.ts';
import {
  AI_DEVELOPMENT_PROGRAM_CATEGORIES,
  FUNDING_SOURCES_SEED,
  SDG_GOALS,
  SDG_PROGRAM_TEMPLATES,
} from '../shared/sdgCatalog.ts';
import { FULL_SUSTAINABLE_PORTFOLIO } from '../shared/sustainablePortfolio.ts';

const dataDir = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'gothg.db');
const db = new DatabaseSync(dbPath);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function toPlain<T>(row: T): T {
  if (row === null || row === undefined) return row;
  return Object.assign({}, row);
}

export function toPlainList<T>(rows: T[]): T[] {
  return rows.map((r) => Object.assign({}, r));
}

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS organizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email_verified INTEGER NOT NULL DEFAULT 0,
      email_verification_token_hash TEXT,
      password_reset_token_hash TEXT,
      password_reset_expires_at TEXT,
      mfa_enabled INTEGER NOT NULL DEFAULT 0,
      mfa_secret TEXT,
      privacy_consent_at TEXT,
      status TEXT NOT NULL DEFAULT 'Active',
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      deleted_at TEXT
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      phone TEXT,
      address TEXT,
      city TEXT,
      emergency_contact TEXT,
      bio TEXT,
      skills TEXT,
      availability TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      rank INTEGER NOT NULL DEFAULT 10,
      description TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
      assigned_by INTEGER REFERENCES users(id),
      assigned_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, role_id)
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash TEXT NOT NULL UNIQUE,
      user_agent TEXT,
      ip_address TEXT,
      mfa_verified INTEGER NOT NULL DEFAULT 1,
      last_reauthenticated_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS members (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
      member_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      membership_status TEXT NOT NULL DEFAULT 'Active',
      ministry_affiliation TEXT,
      joined_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS program_divisions (
      id INTEGER PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      short_name TEXT NOT NULL,
      description TEXT NOT NULL,
      safeguard_note TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ministries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      division_id INTEGER NOT NULL DEFAULT 1 REFERENCES program_divisions(id),
      name TEXT NOT NULL,
      schedule TEXT NOT NULL,
      location TEXT NOT NULL,
      leader_name TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS programs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      division_id INTEGER NOT NULL REFERENCES program_divisions(id),
      description TEXT NOT NULL,
      objectives TEXT NOT NULL,
      target_beneficiaries TEXT NOT NULL,
      coordinator_user_id INTEGER REFERENCES users(id),
      coordinator_name TEXT NOT NULL,
      budget_php REAL NOT NULL DEFAULT 0,
      funding_source TEXT NOT NULL DEFAULT 'General Stewardship',
      start_date TEXT,
      end_date TEXT,
      status TEXT NOT NULL DEFAULT 'Draft',
      approved_by INTEGER REFERENCES users(id),
      approved_at TEXT,
      performance_indicator TEXT,
      impact_summary TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      deleted_at TEXT
    );

    CREATE TABLE IF NOT EXISTS program_milestones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      due_date TEXT,
      status TEXT NOT NULL DEFAULT 'Pending',
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS program_activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      activity_date TEXT NOT NULL,
      location TEXT,
      status TEXT NOT NULL DEFAULT 'Scheduled',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS program_participants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      participant_name TEXT NOT NULL,
      participant_email TEXT NOT NULL,
      role_in_program TEXT NOT NULL DEFAULT 'Participant',
      status TEXT NOT NULL DEFAULT 'Registered',
      registered_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (program_id, participant_email)
    );

    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      division_id INTEGER NOT NULL REFERENCES program_divisions(id),
      program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
      event_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      location TEXT NOT NULL,
      description TEXT NOT NULL,
      capacity INTEGER NOT NULL DEFAULT 100,
      status TEXT NOT NULL DEFAULT 'Scheduled',
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS event_registrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      attendee_name TEXT NOT NULL,
      attendee_email TEXT NOT NULL,
      attendance_status TEXT NOT NULL DEFAULT 'Registered',
      registered_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (event_id, attendee_email)
    );

    CREATE TABLE IF NOT EXISTS volunteers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      skills TEXT NOT NULL,
      availability TEXT NOT NULL,
      preferred_division_id INTEGER REFERENCES program_divisions(id),
      status TEXT NOT NULL DEFAULT 'Active',
      training_completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS volunteer_assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      volunteer_id INTEGER NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
      event_id INTEGER REFERENCES events(id) ON DELETE SET NULL,
      program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
      role_title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Assigned',
      assigned_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS volunteer_hours (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      volunteer_id INTEGER NOT NULL REFERENCES volunteers(id) ON DELETE CASCADE,
      program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
      activity_date TEXT NOT NULL,
      hours REAL NOT NULL,
      notes TEXT,
      verified_by INTEGER REFERENCES users(id),
      verified_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      instructor_name TEXT NOT NULL,
      schedule TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS course_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      student_name TEXT NOT NULL,
      student_email TEXT NOT NULL,
      progress_percent INTEGER NOT NULL DEFAULT 0,
      scholarship_requested INTEGER NOT NULL DEFAULT 0,
      scholarship_status TEXT NOT NULL DEFAULT 'None',
      status TEXT NOT NULL DEFAULT 'Enrolled',
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (course_id, student_email)
    );

    CREATE TABLE IF NOT EXISTS learning_materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      material_type TEXT NOT NULL,
      summary TEXT NOT NULL,
      document_id INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_code TEXT NOT NULL UNIQUE,
      course_id INTEGER REFERENCES courses(id) ON DELETE SET NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      recipient_name TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      title TEXT NOT NULL,
      issued_by INTEGER NOT NULL REFERENCES users(id),
      issued_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS beneficiaries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      beneficiary_code TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      contact_info TEXT,
      household_size INTEGER NOT NULL DEFAULT 1,
      needs_category TEXT NOT NULL,
      consent_recorded INTEGER NOT NULL DEFAULT 1,
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS community_assistance_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      beneficiary_id INTEGER REFERENCES beneficiaries(id) ON DELETE SET NULL,
      division_id INTEGER NOT NULL DEFAULT 2 REFERENCES program_divisions(id),
      requester_name TEXT NOT NULL,
      requester_email TEXT NOT NULL,
      request_type TEXT NOT NULL,
      details TEXT NOT NULL,
      is_confidential INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'Submitted',
      reviewed_by INTEGER REFERENCES users(id),
      resolution_notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS donation_campaigns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      division_id INTEGER REFERENCES program_divisions(id),
      category TEXT NOT NULL,
      goal_amount_php REAL NOT NULL DEFAULT 0,
      is_restricted INTEGER NOT NULL DEFAULT 0,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS donors (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      donor_type TEXT NOT NULL DEFAULT 'Individual',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS donations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      receipt_number TEXT UNIQUE,
      donor_id INTEGER REFERENCES donors(id) ON DELETE SET NULL,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      campaign_id INTEGER REFERENCES donation_campaigns(id) ON DELETE SET NULL,
      donor_name TEXT NOT NULL,
      donor_email TEXT NOT NULL,
      amount_php REAL NOT NULL,
      category TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      reference_code TEXT NOT NULL,
      is_restricted INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Pending Verification',
      recorded_by INTEGER REFERENCES users(id),
      verified_by INTEGER REFERENCES users(id),
      verified_at TEXT,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS financial_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_type TEXT NOT NULL,
      category TEXT NOT NULL,
      program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
      amount_php REAL NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending Approval',
      recorded_by INTEGER NOT NULL REFERENCES users(id),
      approved_by INTEGER REFERENCES users(id),
      approved_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS funding_opportunities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      funder_name TEXT NOT NULL,
      division_id INTEGER REFERENCES program_divisions(id),
      potential_amount_php REAL NOT NULL DEFAULT 0,
      deadline TEXT,
      eligibility_notes TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Identified',
      created_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS funding_applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      opportunity_id INTEGER NOT NULL REFERENCES funding_opportunities(id) ON DELETE CASCADE,
      program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
      requested_amount_php REAL NOT NULL DEFAULT 0,
      approved_amount_php REAL NOT NULL DEFAULT 0,
      received_amount_php REAL NOT NULL DEFAULT 0,
      stage TEXT NOT NULL DEFAULT 'Under Assessment',
      reporting_deadline TEXT,
      deliverable_notes TEXT,
      submitted_by INTEGER REFERENCES users(id),
      approved_by INTEGER REFERENCES users(id),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS partnerships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS partnership_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      partnership_id INTEGER NOT NULL REFERENCES partnerships(id) ON DELETE CASCADE,
      document_id INTEGER NOT NULL,
      doc_type TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media_assets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      asset_type TEXT NOT NULL,
      summary TEXT NOT NULL,
      division_id INTEGER NOT NULL DEFAULT 5 REFERENCES program_divisions(id),
      status TEXT NOT NULL DEFAULT 'Pending Approval',
      created_by INTEGER REFERENCES users(id),
      approved_by INTEGER REFERENCES users(id),
      published_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS community_gallery_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      caption TEXT NOT NULL,
      alt_text TEXT NOT NULL,
      category TEXT NOT NULL,
      year TEXT,
      location TEXT,
      relative_src TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      checksum_sha256 TEXT NOT NULL,
      uploaded_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      division_id INTEGER NOT NULL DEFAULT 5 REFERENCES program_divisions(id),
      is_public INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'Pending Approval',
      created_by INTEGER REFERENCES users(id),
      approved_by INTEGER REFERENCES users(id),
      published_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS prayer_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      requester_name TEXT NOT NULL,
      requester_email TEXT,
      request_category TEXT NOT NULL DEFAULT 'Prayer Request',
      content TEXT NOT NULL,
      is_private INTEGER NOT NULL DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'Received',
      assigned_pastor_id INTEGER REFERENCES users(id),
      pastoral_notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      channel TEXT NOT NULL DEFAULT 'in_app',
      delivery_status TEXT NOT NULL DEFAULT 'Delivered',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      division_id INTEGER REFERENCES program_divisions(id),
      original_filename TEXT NOT NULL,
      stored_filename TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      is_public INTEGER NOT NULL DEFAULT 0,
      checksum_sha256 TEXT NOT NULL,
      uploaded_by INTEGER NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_agents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      assistant_group TEXT NOT NULL,
      division_id INTEGER NOT NULL REFERENCES program_divisions(id),
      description TEXT NOT NULL,
      authorized_roles_json TEXT NOT NULL,
      available_tools_json TEXT NOT NULL,
      approved_data_sources_json TEXT NOT NULL,
      execution_status TEXT NOT NULL DEFAULT 'Active',
      daily_limit INTEGER NOT NULL DEFAULT 40,
      requires_human_approval INTEGER NOT NULL DEFAULT 1,
      prompt_version TEXT NOT NULL DEFAULT 'v1.0',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_tool_permissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      agent_code TEXT NOT NULL REFERENCES ai_agents(agent_code) ON DELETE CASCADE,
      tool_name TEXT NOT NULL,
      is_read_only INTEGER NOT NULL DEFAULT 1,
      requires_approval INTEGER NOT NULL DEFAULT 0,
      UNIQUE (agent_code, tool_name)
    );

    CREATE TABLE IF NOT EXISTS ai_agent_executions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      approved_at TEXT,
      approval_notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS ai_usage_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      execution_id INTEGER NOT NULL REFERENCES ai_agent_executions(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      agent_code TEXT NOT NULL,
      provider TEXT NOT NULL,
      model_name TEXT NOT NULL,
      estimated_tokens INTEGER NOT NULL DEFAULT 0,
      latency_ms INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Success',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      actor_email TEXT,
      action TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT,
      approval_status TEXT,
      evidence_json TEXT,
      ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      is_secret INTEGER NOT NULL DEFAULT 0,
      updated_by INTEGER REFERENCES users(id),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS roadmap_phases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phase_number INTEGER NOT NULL UNIQUE,
      title TEXT NOT NULL,
      responsible_role TEXT NOT NULL,
      week_range TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Planned',
      deliverables TEXT NOT NULL,
      acceptance_criteria TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS release_gates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      gate_number INTEGER NOT NULL UNIQUE,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      notes TEXT,
      verified_by INTEGER REFERENCES users(id),
      verified_at TEXT
    );

    CREATE TABLE IF NOT EXISTS compliance_checklist (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      law_reference TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Implemented',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS data_subject_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      requester_name TEXT NOT NULL,
      requester_email TEXT NOT NULL,
      request_type TEXT NOT NULL,
      details TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Submitted',
      handled_by INTEGER REFERENCES users(id),
      resolution_notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS security_incidents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      severity TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Open',
      reported_by INTEGER REFERENCES users(id),
      resolved_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      resolved_at TEXT
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sdgs (
      sdg_number INTEGER PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      short_name TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      focus_areas_json TEXT NOT NULL,
      ph_priority_note TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sdg_targets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sdg_number INTEGER NOT NULL REFERENCES sdgs(sdg_number) ON DELETE CASCADE,
      target_code TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      indicator_summary TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS program_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      category_group TEXT NOT NULL,
      description TEXT NOT NULL,
      is_ai_category INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS program_objectives (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
      objective_code TEXT NOT NULL,
      statement TEXT NOT NULL,
      sdg_target_code TEXT,
      status TEXT NOT NULL DEFAULT 'Planned',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS program_indicators (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
      indicator_name TEXT NOT NULL,
      unit TEXT NOT NULL DEFAULT 'count',
      baseline_value REAL NOT NULL DEFAULT 0,
      planned_target REAL NOT NULL DEFAULT 0,
      reported_value REAL NOT NULL DEFAULT 0,
      verified_value REAL NOT NULL DEFAULT 0,
      verification_status TEXT NOT NULL DEFAULT 'Pending Verification',
      sdg_number INTEGER,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS program_tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      board_column TEXT NOT NULL DEFAULT 'Backlog',
      priority TEXT NOT NULL DEFAULT 'Medium',
      assignee_name TEXT,
      start_date TEXT,
      due_date TEXT,
      progress_percent INTEGER NOT NULL DEFAULT 0,
      created_by INTEGER REFERENCES users(id),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS program_budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
      line_item TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Operations',
      planned_php REAL NOT NULL DEFAULT 0,
      allocated_php REAL NOT NULL DEFAULT 0,
      utilized_php REAL NOT NULL DEFAULT 0,
      funding_source TEXT,
      status TEXT NOT NULL DEFAULT 'Planned',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS grant_documents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doc_type TEXT NOT NULL,
      title TEXT NOT NULL,
      program_id INTEGER REFERENCES programs(id) ON DELETE SET NULL,
      opportunity_id INTEGER REFERENCES funding_opportunities(id) ON DELETE SET NULL,
      content_markdown TEXT NOT NULL,
      verification_status TEXT NOT NULL DEFAULT 'Draft',
      generated_by_ai INTEGER NOT NULL DEFAULT 0,
      provider TEXT,
      model_name TEXT,
      created_by INTEGER NOT NULL REFERENCES users(id),
      reviewed_by INTEGER REFERENCES users(id),
      reviewed_at TEXT,
      review_notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS beneficiary_enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      program_id INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
      beneficiary_id INTEGER NOT NULL REFERENCES beneficiaries(id) ON DELETE CASCADE,
      service_delivered TEXT NOT NULL,
      attendance_count INTEGER NOT NULL DEFAULT 0,
      training_completed INTEGER NOT NULL DEFAULT 0,
      feedback_summary TEXT,
      consent_verified INTEGER NOT NULL DEFAULT 1,
      recorded_by INTEGER REFERENCES users(id),
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE (program_id, beneficiary_id)
    );

    CREATE TABLE IF NOT EXISTS impact_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      reporting_period TEXT NOT NULL,
      sdg_number INTEGER,
      division_id INTEGER REFERENCES program_divisions(id),
      planned_summary TEXT,
      reported_summary TEXT,
      verified_summary TEXT,
      status TEXT NOT NULL DEFAULT 'Draft',
      created_by INTEGER REFERENCES users(id),
      approved_by INTEGER REFERENCES users(id),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_audit_created_at ON audit_logs(created_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token_hash);
    CREATE INDEX IF NOT EXISTS idx_programs_div ON programs(division_id, status);
    CREATE INDEX IF NOT EXISTS idx_donations_status ON donations(status);
    CREATE INDEX IF NOT EXISTS idx_ai_exec_status ON ai_agent_executions(approval_status, created_at);
    CREATE INDEX IF NOT EXISTS idx_program_tasks_prog ON program_tasks(program_id, board_column);
    CREATE INDEX IF NOT EXISTS idx_grant_docs_prog ON grant_documents(program_id, verification_status);
  `);

  ensureOrganizationColumns();
  ensureExtendedColumns();
  seedReferenceData();
}

function getColumnSet(tableName: string): Set<string> {
  const cols = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  return new Set(cols.map((c) => c.name));
}

function ensureOrganizationColumns(): void {
  const colNames = getColumnSet('organizations');
  if (!colNames.has('contact_person')) {
    db.exec("ALTER TABLE organizations ADD COLUMN contact_person TEXT NOT NULL DEFAULT 'Bishop Orly Languisan';");
  }
  if (!colNames.has('office_address')) {
    db.exec("ALTER TABLE organizations ADD COLUMN office_address TEXT NOT NULL DEFAULT '8 Mascap Road, Mascap, Rodriguez, Rizal, Philippines';");
  }
  if (!colNames.has('contact_email')) {
    db.exec("ALTER TABLE organizations ADD COLUMN contact_email TEXT NOT NULL DEFAULT 'info@gothgchurchincorporated.com';");
  }
  if (!colNames.has('mobile_phone')) {
    db.exec("ALTER TABLE organizations ADD COLUMN mobile_phone TEXT NOT NULL DEFAULT '+63 916 336 0944';");
  }
  if (!colNames.has('whatsapp_number')) {
    db.exec("ALTER TABLE organizations ADD COLUMN whatsapp_number TEXT NOT NULL DEFAULT '+63 916 336 0944';");
  }
}

function ensureExtendedColumns(): void {
  // 1. Extended 24-field SDG & AI Innovation columns on programs
  const progCols = getColumnSet('programs');
  const hadIsPublic = progCols.has('is_public');
  const progAdds: Array<[string, string]> = [
    ['executive_summary', "TEXT NOT NULL DEFAULT ''"],
    ['geographic_coverage', "TEXT NOT NULL DEFAULT 'Local Community & Philippine Chapters'"],
    ['community_needs', "TEXT NOT NULL DEFAULT ''"],
    ['primary_sdg', 'INTEGER NOT NULL DEFAULT 1'],
    ['sdg_numbers_json', "TEXT NOT NULL DEFAULT '[1]'"],
    ['sdg_targets_json', "TEXT NOT NULL DEFAULT '[]'"],
    ['secondary_divisions_json', "TEXT NOT NULL DEFAULT '[]'"],
    ['potential_partners', "TEXT NOT NULL DEFAULT ''"],
    ['estimated_budget_php', 'REAL NOT NULL DEFAULT 0'],
    ['proposed_funding_sources', "TEXT NOT NULL DEFAULT 'General Stewardship'"],
    ['implementation_timeline', "TEXT NOT NULL DEFAULT '12 Months'"],
    ['expected_outputs', "TEXT NOT NULL DEFAULT ''"],
    ['expected_outcomes', "TEXT NOT NULL DEFAULT ''"],
    ['impact_indicators', "TEXT NOT NULL DEFAULT ''"],
    ['me_framework', "TEXT NOT NULL DEFAULT ''"],
    ['sustainability_strategy', "TEXT NOT NULL DEFAULT ''"],
    ['risk_assessment', "TEXT NOT NULL DEFAULT ''"],
    ['required_approvals', "TEXT NOT NULL DEFAULT 'Division Director, Program Director, Executive Director'"],
    ['funding_eligibility_status', "TEXT NOT NULL DEFAULT 'Eligibility Pending Review'"],
    ['sector_category', "TEXT NOT NULL DEFAULT 'Community Development'"],
    ['is_ai_innovation', 'INTEGER NOT NULL DEFAULT 0'],
    ['ai_category', 'TEXT'],
    ['is_template', 'INTEGER NOT NULL DEFAULT 0'],
    ['is_public', 'INTEGER NOT NULL DEFAULT 0'],
    ['is_sdg_portfolio', 'INTEGER NOT NULL DEFAULT 0'],
    ['program_number', "TEXT NOT NULL DEFAULT ''"],
    ['image_url', "TEXT NOT NULL DEFAULT ''"],
    ['development_problem', "TEXT NOT NULL DEFAULT ''"],
    ['proposed_solution', "TEXT NOT NULL DEFAULT ''"],
    ['proposed_activities', "TEXT NOT NULL DEFAULT ''"],
    ['potential_funding_themes', "TEXT NOT NULL DEFAULT ''"],
    ['partnership_opportunities', "TEXT NOT NULL DEFAULT ''"],
    ['project_location', "TEXT NOT NULL DEFAULT 'Philippine Community Chapters (Site Scoping Pending)'"],
    ['project_duration', "TEXT NOT NULL DEFAULT '12–24 Months (Indicative)'"],
    ['indicative_budget_label', "TEXT NOT NULL DEFAULT 'Pending formal grant scoping (PHP)'"],
    ['project_readiness', "TEXT NOT NULL DEFAULT 'Concept & Scoping Stage'"],
    ['is_additional_initiative', 'INTEGER NOT NULL DEFAULT 0'],
  ];
  for (const [col, def] of progAdds) {
    if (!progCols.has(col)) {
      db.exec(`ALTER TABLE programs ADD COLUMN ${col} ${def};`);
    }
  }
  if (!hadIsPublic) {
    db.exec("UPDATE programs SET is_public = 1 WHERE status IN ('Approved', 'Active', 'Completed') AND is_template = 0;");
  }

  // 2. Extended columns on funding_opportunities
  const oppCols = getColumnSet('funding_opportunities');
  const oppAdds: Array<[string, string]> = [
    ['official_program_name', "TEXT NOT NULL DEFAULT ''"],
    ['source_url', "TEXT NOT NULL DEFAULT ''"],
    ['funding_category', "TEXT NOT NULL DEFAULT 'Institutional Grant'"],
    ['geographic_eligibility', "TEXT NOT NULL DEFAULT 'Philippines'"],
    ['eligible_applicant_types', "TEXT NOT NULL DEFAULT 'Non-stock Non-profit / FBO / NGO'"],
    ['funding_range_text', "TEXT NOT NULL DEFAULT 'Subject to Call Guidelines'"],
    ['required_documents', "TEXT NOT NULL DEFAULT 'SEC Registration, Board Resolution, Proposal, Budget'"],
    ['application_process', "TEXT NOT NULL DEFAULT 'Verify official portal call and eligibility prior to drafting.'"],
    ['sdg_numbers_json', "TEXT NOT NULL DEFAULT '[]'"],
    ['matched_program_ids_json', "TEXT NOT NULL DEFAULT '[]'"],
    ['eligibility_assessment', "TEXT NOT NULL DEFAULT 'Requires Further Verification'"],
    ['verification_date', "TEXT NOT NULL DEFAULT ''"],
    ['source_reliability', "TEXT NOT NULL DEFAULT 'Unverified — Requires Official Confirmation'"],
  ];
  for (const [col, def] of oppAdds) {
    if (!oppCols.has(col)) {
      db.exec(`ALTER TABLE funding_opportunities ADD COLUMN ${col} ${def};`);
    }
  }

  // 3. Extended columns on funding_applications
  const appCols = getColumnSet('funding_applications');
  const appAdds: Array<[string, string]> = [
    ['eligibility_score', 'INTEGER NOT NULL DEFAULT 0'],
    ['eligibility_status', "TEXT NOT NULL DEFAULT 'Requires further verification'"],
    ['match_explanation_json', "TEXT NOT NULL DEFAULT '{}'"],
    ['pipeline_stage', "TEXT NOT NULL DEFAULT '1. Opportunity identified'"],
  ];
  for (const [col, def] of appAdds) {
    if (!appCols.has(col)) {
      db.exec(`ALTER TABLE funding_applications ADD COLUMN ${col} ${def};`);
    }
  }

  // 4. Extended governance columns on ai_agents
  const agentCols = getColumnSet('ai_agents');
  const agentAdds: Array<[string, string]> = [
    ['operational_boundaries', "TEXT NOT NULL DEFAULT ''"],
    ['human_supervisor', "TEXT NOT NULL DEFAULT 'AI Development Administrator / Program Director'"],
    ['security_classification', "TEXT NOT NULL DEFAULT 'Internal Restricted (RA 10173)'"],
    ['performance_metrics_json', "TEXT NOT NULL DEFAULT '{\"evaluationsCompleted\":0,\"humanApprovalRate\":\"Pending Baseline\"}'"],
    ['testing_status', "TEXT NOT NULL DEFAULT 'Staging Verified'"],
    ['deployment_status', "TEXT NOT NULL DEFAULT 'Pilot — Human-Gated'"],
    ['assigned_tasks_json', "TEXT NOT NULL DEFAULT '[]'"],
  ];
  for (const [col, def] of agentAdds) {
    if (!agentCols.has(col)) {
      db.exec(`ALTER TABLE ai_agents ADD COLUMN ${col} ${def};`);
    }
  }
}

function seedReferenceData(): void {
  const upsertOrg = db.prepare(`
    INSERT INTO organizations (
      id, legal_name, operating_name, reg_number, tagline, promise,
      contact_person, office_address, contact_email, mobile_phone, whatsapp_number, mission, vision, updated_at
    )
    VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(reg_number) DO UPDATE SET
      legal_name = excluded.legal_name,
      operating_name = excluded.operating_name,
      tagline = excluded.tagline,
      promise = excluded.promise,
      contact_person = excluded.contact_person,
      office_address = excluded.office_address,
      contact_email = excluded.contact_email,
      mobile_phone = excluded.mobile_phone,
      whatsapp_number = excluded.whatsapp_number,
      mission = excluded.mission,
      vision = excluded.vision,
      updated_at = datetime('now')
  `);
  upsertOrg.run(
    ORG_INFO.legalName,
    ORG_INFO.operatingName,
    ORG_INFO.regNumber,
    ORG_INFO.tagline,
    ORG_INFO.promise,
    ORG_INFO.contactPerson,
    ORG_INFO.officeAddress,
    ORG_INFO.email,
    ORG_INFO.mobilePhone,
    ORG_INFO.whatsappNumber,
    ORG_INFO.mission,
    ORG_INFO.vision,
  );

  const insertRole = db.prepare(`
    INSERT INTO roles (slug, name, rank, description)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      rank = excluded.rank,
      description = excluded.description
  `);
  for (const role of ROLES_CATALOG) {
    insertRole.run(role.slug, role.name, role.rank, role.description);
  }

  const insertPerm = db.prepare(`
    INSERT INTO permissions (key, label, category)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET
      label = excluded.label,
      category = excluded.category
  `);
  for (const perm of PERMISSIONS_CATALOG) {
    insertPerm.run(perm.key, perm.label, perm.category);
  }

  // Ensure default role permissions are linked idempotently for all roles (preserving any admin customizations on existing roles)
  const getRole = db.prepare('SELECT id FROM roles WHERE slug = ?');
  const getPerm = db.prepare('SELECT id FROM permissions WHERE key = ?');
  const countPermsForRole = db.prepare('SELECT COUNT(*) AS cnt FROM role_permissions WHERE role_id = ?');
  const linkRolePerm = db.prepare('INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)');
  for (const [roleSlug, permKeys] of Object.entries(DEFAULT_ROLE_PERMISSIONS)) {
    const roleRow = getRole.get(roleSlug) as { id: number } | undefined;
    if (!roleRow) continue;
    const existingForRole = (countPermsForRole.get(roleRow.id) as { cnt: number }).cnt;
    if (existingForRole === 0 || roleSlug === 'super_administrator') {
      for (const permKey of permKeys) {
        const permRow = getPerm.get(permKey) as { id: number } | undefined;
        if (permRow) {
          linkRolePerm.run(roleRow.id, permRow.id);
        }
      }
    }
  }

  const insertDiv = db.prepare(`
    INSERT INTO program_divisions (id, slug, code, name, short_name, description, safeguard_note)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      slug = excluded.slug,
      code = excluded.code,
      name = excluded.name,
      short_name = excluded.short_name,
      description = excluded.description,
      safeguard_note = excluded.safeguard_note
  `);
  for (const div of PROGRAM_DIVISIONS) {
    insertDiv.run(div.id, div.slug, div.code, div.name, div.shortName, div.description, div.safeguardNote);
  }

  // Seed 17 UN SDGs + Targets
  const upsertSdg = db.prepare(`
    INSERT INTO sdgs (sdg_number, code, title, short_name, color_hex, focus_areas_json, ph_priority_note)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(sdg_number) DO UPDATE SET
      code = excluded.code,
      title = excluded.title,
      short_name = excluded.short_name,
      color_hex = excluded.color_hex,
      focus_areas_json = excluded.focus_areas_json,
      ph_priority_note = excluded.ph_priority_note
  `);
  const upsertSdgTarget = db.prepare(`
    INSERT INTO sdg_targets (sdg_number, target_code, title, indicator_summary)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(target_code) DO UPDATE SET
      title = excluded.title,
      indicator_summary = excluded.indicator_summary
  `);
  for (const sdg of SDG_GOALS) {
    upsertSdg.run(
      sdg.sdgNumber,
      sdg.code,
      sdg.title,
      sdg.shortName,
      sdg.colorHex,
      JSON.stringify(sdg.focusAreas),
      sdg.phPriorityNote,
    );
    for (const target of sdg.targets) {
      upsertSdgTarget.run(sdg.sdgNumber, target.targetCode, target.title, target.indicatorSummary);
    }
  }

  // Seed Program Categories (General Sectors + 18 AI Innovation Categories)
  const upsertCategory = db.prepare(`
    INSERT INTO program_categories (slug, name, category_group, description, is_ai_category)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(slug) DO UPDATE SET
      name = excluded.name,
      category_group = excluded.category_group,
      description = excluded.description,
      is_ai_category = excluded.is_ai_category
  `);
  const sectorCategories = [
    ['faith-ministry', 'Faith & Ministry', 'Core Sectors', 'Pastoral care, discipleship, worship, and faith-based community formation.', 0],
    ['community-development', 'Community Development', 'Core Sectors', 'Food security, housing readiness, barangay resilience, and inclusive social protection.', 0],
    ['education', 'Education', 'Core Sectors', 'Scholarships, literacy, leadership formation, and lifelong learning.', 0],
    ['healthcare-wellness', 'Healthcare & Wellness', 'Core Sectors', 'Non-clinical preventive wellness education, mental health circles, and referrals.', 0],
    ['livelihood-enterprise', 'Livelihood & Enterprise', 'Core Sectors', 'Micro-enterprise incubation, decent work skills, and cooperative stewardship.', 0],
    ['environment-energy', 'Environment & Energy', 'Core Sectors', 'Clean water, community solar, reforestation, climate action, and circular waste.', 0],
    ['media-governance', 'Media & Governance', 'Core Sectors', 'Public storytelling, accountability, peacebuilding, and institutional transparency.', 0],
    ['ai-digital-innovation', 'AI & Digital Innovation', 'Core Sectors', 'Human-centered AI literacy, research, tools, and responsible cybersecurity.', 1],
  ] as const;
  for (const cat of sectorCategories) {
    upsertCategory.run(cat[0], cat[1], cat[2], cat[3], cat[4]);
  }
  for (const aiCat of AI_DEVELOPMENT_PROGRAM_CATEGORIES) {
    const slug = `ai-${aiCat.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    upsertCategory.run(slug, aiCat, 'GOTHG AI Innovation Network', `AI Development Track: ${aiCat}`, 1);
  }

  // Seed 54 Comprehensive 24-Field SDG Program Templates (Strict: is_template = 1, is_public = 0, Template (Pending Review))
  const insertTemplate = db.prepare(`
    INSERT OR IGNORE INTO programs (
      program_code, title, division_id, description, objectives, target_beneficiaries,
      coordinator_name, budget_php, funding_source, status, performance_indicator,
      executive_summary, geographic_coverage, community_needs, primary_sdg,
      sdg_numbers_json, sdg_targets_json, secondary_divisions_json, potential_partners,
      estimated_budget_php, proposed_funding_sources, implementation_timeline,
      expected_outputs, expected_outcomes, impact_indicators, me_framework,
      sustainability_strategy, risk_assessment, required_approvals,
      funding_eligibility_status, sector_category, is_ai_innovation, ai_category,
      is_template, is_public
    ) VALUES (?, ?, ?, ?, ?, ?, 'Pending Division Director Assignment', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)
  `);
  const findProgIdByCode = db.prepare('SELECT id FROM programs WHERE program_code = ?');
  const countObjs = db.prepare('SELECT COUNT(*) AS cnt FROM program_objectives WHERE program_id = ?');
  const countInds = db.prepare('SELECT COUNT(*) AS cnt FROM program_indicators WHERE program_id = ?');
  const countBuds = db.prepare('SELECT COUNT(*) AS cnt FROM program_budgets WHERE program_id = ?');
  const insertObj = db.prepare(
    'INSERT INTO program_objectives (program_id, objective_code, statement, sdg_target_code, status) VALUES (?, ?, ?, ?, ?)',
  );
  const insertInd = db.prepare(
    'INSERT INTO program_indicators (program_id, indicator_name, unit, baseline_value, planned_target, reported_value, verified_value, verification_status, sdg_number) VALUES (?, ?, ?, 0, ?, 0, 0, ?, ?)',
  );
  const insertBud = db.prepare(
    'INSERT INTO program_budgets (program_id, line_item, category, planned_php, allocated_php, utilized_php, funding_source, status) VALUES (?, ?, ?, ?, 0, 0, ?, ?)',
  );

  for (const tpl of SDG_PROGRAM_TEMPLATES) {
    insertTemplate.run(
      tpl.programCode,
      tpl.title,
      tpl.divisionId,
      tpl.description,
      tpl.objectives,
      tpl.targetBeneficiaries,
      tpl.estimatedBudgetPhp,
      tpl.proposedFundingSources,
      tpl.status,
      tpl.impactIndicators,
      tpl.executiveSummary,
      tpl.geographicCoverage,
      tpl.communityNeeds,
      tpl.primarySdg,
      JSON.stringify(tpl.sdgNumbers),
      JSON.stringify(tpl.sdgTargets),
      JSON.stringify(tpl.secondaryDivisions),
      tpl.potentialPartners,
      tpl.estimatedBudgetPhp,
      tpl.proposedFundingSources,
      tpl.implementationTimeline,
      tpl.expectedOutputs,
      tpl.expectedOutcomes,
      tpl.impactIndicators,
      tpl.meFramework,
      tpl.sustainabilityStrategy,
      tpl.riskAssessment,
      tpl.requiredApprovals,
      tpl.fundingEligibilityStatus,
      tpl.sectorCategory,
      tpl.isAiInnovation ? 1 : 0,
      tpl.aiCategory || null,
    );

    const progRow = findProgIdByCode.get(tpl.programCode) as { id: number } | undefined;
    if (!progRow) continue;

    if ((countObjs.get(progRow.id) as { cnt: number }).cnt === 0) {
      insertObj.run(
        progRow.id,
        'OBJ-01',
        tpl.objectives,
        tpl.sdgTargets[0]?.split(' ')[0] || `${tpl.primarySdg}.1`,
        'Planned',
      );
    }
    if ((countInds.get(progRow.id) as { cnt: number }).cnt === 0) {
      insertInd.run(
        progRow.id,
        tpl.impactIndicators.split(';')[0]?.trim() || 'Primary Program Output',
        'beneficiaries / units',
        100,
        'Pending Verification',
        tpl.primarySdg,
      );
    }
    if ((countBuds.get(progRow.id) as { cnt: number }).cnt === 0) {
      const opsAmount = Math.round(tpl.estimatedBudgetPhp * 0.65);
      const meAmount = Math.max(0, tpl.estimatedBudgetPhp - opsAmount);
      insertBud.run(progRow.id, 'Core Program Delivery & Community Materials', 'Program Operations', opsAmount, tpl.proposedFundingSources, 'Planned');
      insertBud.run(progRow.id, 'Training, M&E & Safeguarding Compliance', 'Monitoring & Governance', meAmount, tpl.proposedFundingSources, 'Planned');
    }
  }

  // Seed 20 Sustainable Development & Global Partnerships Portfolio Programs (DEV-01..DEV-20)
  // Uses is_sdg_portfolio = 1 and is_template = 0 so /api/public/programs keeps its strict Active/Approved gate for templates.
  const insertPortfolioProg = db.prepare(`
    INSERT OR IGNORE INTO programs (
      program_code, program_number, title, division_id, description, objectives, target_beneficiaries,
      coordinator_name, budget_php, funding_source, status, performance_indicator,
      executive_summary, geographic_coverage, community_needs, primary_sdg,
      sdg_numbers_json, sdg_targets_json, secondary_divisions_json, potential_partners,
      estimated_budget_php, proposed_funding_sources, implementation_timeline,
      expected_outputs, expected_outcomes, impact_indicators, me_framework,
      sustainability_strategy, risk_assessment, required_approvals,
      funding_eligibility_status, sector_category, is_ai_innovation, ai_category,
      is_template, is_public, is_sdg_portfolio, is_additional_initiative,
      development_problem, proposed_solution, proposed_activities,
      potential_funding_themes, partnership_opportunities,
      project_location, project_duration, indicative_budget_label, project_readiness
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?,
      'GOTHG Program Development Desk', 0, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, '[]', ?,
      0, ?, ?,
      ?, ?, ?, ?,
      'Community co-ownership, multi-stakeholder partnerships, and transparent governance.',
      'Subject to RA 10173 data privacy compliance, safeguarding policies, and pre-implementation partner vetting.',
      'Division Director, Program Director, Executive Director',
      'Open for Institutional & Grant Partnerships', ?, ?, ?,
      0, 1, 1, ?,
      ?, ?, ?,
      ?, ?,
      ?, ?, ?, ?
    )
  `);

  for (const item of FULL_SUSTAINABLE_PORTFOLIO) {
    const primarySdg = item.sdgNumbers[0] ?? 1;
    const objectivesText = item.objectives.join('; ');
    const activitiesJson = JSON.stringify(item.proposedActivities);
    const themesJson = JSON.stringify(item.potentialFundingThemes);
    const partnersJson = JSON.stringify(item.partnershipOpportunities);
    const indicatorsText = item.measurableIndicators.join('; ');

    insertPortfolioProg.run(
      item.programCode,
      item.programNumber,
      item.title,
      item.divisionId,
      item.shortDescription,
      objectivesText,
      item.targetBeneficiaries,
      item.potentialFundingThemes.join(', '),
      item.status,
      indicatorsText,
      item.shortDescription,
      item.projectLocation,
      item.developmentProblem,
      primarySdg,
      JSON.stringify(item.sdgNumbers),
      JSON.stringify(item.sdgTargets),
      item.partnershipOpportunities.join('; '),
      item.potentialFundingThemes.join(', '),
      item.projectDuration,
      activitiesJson,
      item.expectedOutcomes,
      indicatorsText,
      item.meFramework,
      item.developmentSector,
      item.isAiInitiative ? 1 : 0,
      item.isAiInitiative ? 'GOTHG AI Innovation & Development Network' : null,
      item.isAdditional ? 1 : 0,
      item.developmentProblem,
      item.proposedSolution,
      activitiesJson,
      themesJson,
      partnersJson,
      item.projectLocation,
      item.projectDuration,
      item.indicativeBudgetLabel,
      item.projectReadiness,
    );

    const pRow = findProgIdByCode.get(item.programCode) as { id: number } | undefined;
    if (!pRow) continue;

    if ((countObjs.get(pRow.id) as { cnt: number }).cnt === 0) {
      item.objectives.forEach((objStatement, idx) => {
        insertObj.run(
          pRow.id,
          `OBJ-${String(idx + 1).padStart(2, '0')}`,
          objStatement,
          item.sdgTargets[idx]?.split(' ')[0] || `${primarySdg}.1`,
          'Planned',
        );
      });
    }
    if ((countInds.get(pRow.id) as { cnt: number }).cnt === 0) {
      item.measurableIndicators.forEach((indName) => {
        insertInd.run(pRow.id, indName, 'verified baseline', 0, 'Baseline Scoping Pending', primarySdg);
      });
    }
  }

  // Seed 16 Institutional Funding Opportunities Idempotently (All Prospective / Verification Required)
  const findOppByTitle = db.prepare('SELECT id FROM funding_opportunities WHERE title = ?');
  const insertOpp = db.prepare(`
    INSERT INTO funding_opportunities (
      title, funder_name, division_id, potential_amount_php, deadline, eligibility_notes, status,
      official_program_name, source_url, funding_category, geographic_eligibility,
      eligible_applicant_types, funding_range_text, required_documents, application_process,
      sdg_numbers_json, eligibility_assessment, verification_date, source_reliability
    ) VALUES (?, ?, ?, ?, ?, ?, 'Identified', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const opp of FUNDING_SOURCES_SEED) {
    const existing = findOppByTitle.get(opp.title) as { id: number } | undefined;
    if (!existing) {
      insertOpp.run(
        opp.title,
        opp.funderName,
        opp.divisionId,
        opp.potentialAmountPhp,
        opp.deadline,
        opp.eligibilityNotes,
        opp.officialProgramName,
        opp.sourceUrl,
        opp.fundingCategory,
        opp.geographicEligibility,
        opp.eligibleApplicantTypes,
        opp.fundingRangeText,
        opp.requiredDocuments,
        opp.applicationProcess,
        JSON.stringify(opp.sdgNumbers),
        opp.eligibilityAssessment,
        opp.verificationDate,
        opp.sourceReliability,
      );
    }
  }

  const insertAgent = db.prepare(`
    INSERT INTO ai_agents (
      agent_code, name, assistant_group, division_id, description,
      authorized_roles_json, available_tools_json, approved_data_sources_json,
      daily_limit, requires_human_approval, operational_boundaries,
      human_supervisor, security_classification, assigned_tasks_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(agent_code) DO UPDATE SET
      name = excluded.name,
      assistant_group = excluded.assistant_group,
      division_id = excluded.division_id,
      description = excluded.description,
      authorized_roles_json = excluded.authorized_roles_json,
      available_tools_json = excluded.available_tools_json,
      approved_data_sources_json = excluded.approved_data_sources_json,
      daily_limit = excluded.daily_limit,
      requires_human_approval = excluded.requires_human_approval,
      operational_boundaries = excluded.operational_boundaries,
      assigned_tasks_json = excluded.assigned_tasks_json,
      updated_at = datetime('now')
  `);
  const insertToolPerm = db.prepare(`
    INSERT OR IGNORE INTO ai_tool_permissions (agent_code, tool_name, is_read_only, requires_approval)
    VALUES (?, ?, 1, ?)
  `);
  for (const agent of AI_AGENTS_CATALOG) {
    insertAgent.run(
      agent.agentCode,
      agent.name,
      agent.assistantGroup,
      agent.divisionId,
      agent.description,
      JSON.stringify(agent.authorizedRoles),
      JSON.stringify(agent.availableTools),
      JSON.stringify(agent.approvedDataSources),
      agent.dailyLimit,
      agent.requiresHumanApproval ? 1 : 0,
      agent.operationalBoundaries,
      'AI Development Administrator / Program Director',
      agent.divisionId === 4 ? 'Confidential / RA 10173 Guarded' : 'Internal Restricted (RA 10173)',
      JSON.stringify(agent.availableTools),
    );
    for (const tool of agent.availableTools) {
      insertToolPerm.run(agent.agentCode, tool, agent.requiresHumanApproval ? 1 : 0);
    }
  }

  const insertRoadmap = db.prepare(`
    INSERT OR IGNORE INTO roadmap_phases (phase_number, title, responsible_role, week_range, status, deliverables, acceptance_criteria)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const phase of ROADMAP_PHASES_SEED) {
    insertRoadmap.run(
      phase.phaseNumber,
      phase.title,
      phase.responsibleRole,
      phase.weekRange,
      phase.status,
      phase.deliverables,
      phase.acceptanceCriteria,
    );
  }

  const insertGate = db.prepare(`
    INSERT OR IGNORE INTO release_gates (gate_number, title, status, notes)
    VALUES (?, ?, ?, ?)
  `);
  for (const gate of RELEASE_GATES_SEED) {
    insertGate.run(gate.gateNumber, gate.title, gate.status, gate.notes);
  }

  const insertChecklist = db.prepare(`
    INSERT OR IGNORE INTO compliance_checklist (code, title, law_reference, status)
    VALUES (?, ?, ?, ?)
  `);
  for (const item of COMPLIANCE_CHECKLIST_SEED) {
    insertChecklist.run(item.code, item.title, item.lawReference, item.status);
  }

  const insertSetting = db.prepare('INSERT OR IGNORE INTO system_settings (key, value, is_secret) VALUES (?, ?, 0)');
  const upsertOrgSetting = db.prepare(`
    INSERT INTO system_settings (key, value, is_secret, updated_at)
    VALUES (?, ?, 0, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')
  `);
  insertSetting.run('ai_default_provider', process.env.AI_PROVIDER || 'gemini');
  insertSetting.run('ai_default_model', process.env.AI_MODEL || 'gemini-4-hydrogen');
  insertSetting.run('public_registration_enabled', 'true');
  insertSetting.run('data_retention_days', '1825');
  insertSetting.run('environment_mode', process.env.NODE_ENV || 'staging');
  upsertOrgSetting.run('organization_legal_name', ORG_INFO.legalName);
  upsertOrgSetting.run('organization_operating_name', ORG_INFO.operatingName);
  upsertOrgSetting.run('organization_reg_number', ORG_INFO.regNumber);
  upsertOrgSetting.run('organization_platform_name', ORG_INFO.platformName);
  upsertOrgSetting.run('organization_ai_initiative_name', ORG_INFO.aiInitiativeName);
  upsertOrgSetting.run('organization_purpose_statement', ORG_INFO.purposeStatement);
  upsertOrgSetting.run('organization_contact_person', ORG_INFO.contactPerson);
  upsertOrgSetting.run('organization_office_address', ORG_INFO.officeAddress);
  upsertOrgSetting.run('organization_email', ORG_INFO.email);
  upsertOrgSetting.run('organization_mobile_phone', ORG_INFO.mobilePhone);
  upsertOrgSetting.run('organization_whatsapp_number', ORG_INFO.whatsappNumber);
}

export { db };
