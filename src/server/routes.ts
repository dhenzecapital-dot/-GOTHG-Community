import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { db, toPlain, toPlainList } from './db.ts';
import {
  assignRoleToUser,
  attachAuth,
  clearSessionCookie,
  createSessionForUser,
  getUserRolesAndPermissions,
  hashPassword,
  hashToken,
  isSuperAdminClaimed,
  requireAuth,
  requirePermission,
  setSessionCookie,
  verifyPassword,
  type AuthRequest,
} from './auth.ts';
import { createNotification, logAuditEvent } from './audit.ts';
import { getAIProviderStatus, orchestrateAgentExecution } from './aiOrchestrator.ts';
import { ORG_INFO } from '../shared/constants.ts';
import {
  AI_DEVELOPMENT_PROGRAM_CATEGORIES,
  FUNDING_PIPELINE_STAGES,
  GRANT_DOCUMENT_TYPES,
  SDG_GOALS,
} from '../shared/sdgCatalog.ts';
import {
  buildVerifiedGrantOutline,
  evaluateFundingMatches,
  generateAiGrantDocument,
} from './fundingEngine.ts';
import {
  createSignedDownloadToken,
  resolveVaultFile,
  savePrivateDocument,
  verifySignedDownloadToken,
} from './storage.ts';

export const apiRouter = Router();
apiRouter.use(attachAuth);

function getIntegrationStatus() {
  const aiStatus = getAIProviderStatus();
  const orgRow = toPlain(
    db.prepare('SELECT contact_email, mobile_phone, whatsapp_number FROM organizations LIMIT 1').get() as
      | { contact_email?: string; mobile_phone?: string; whatsapp_number?: string }
      | undefined,
  );
  return {
    database: {
      activeEngine: 'node:sqlite (Local Relational Store)',
      postgresqlConfigured: Boolean(process.env.DATABASE_URL),
      status: 'Connected (Relational SQLite)',
      note: process.env.DATABASE_URL
        ? 'DATABASE_URL detected for PostgreSQL target.'
        : 'PostgreSQL DATABASE_URL not configured; running on server-side relational SQLite store.',
    },
    ai: aiStatus,
    email: {
      configured: Boolean(process.env.EMAIL_PROVIDER_API_KEY),
      fromAddress: process.env.EMAIL_FROM_ADDRESS || orgRow?.contact_email || ORG_INFO.email,
      status: process.env.EMAIL_PROVIDER_API_KEY
        ? 'Configured'
        : 'Not Configured (Verification & reset emails remain in staging queue)',
    },
    payments: {
      configured: Boolean(process.env.PAYMENT_GATEWAY_SECRET),
      status: process.env.PAYMENT_GATEWAY_SECRET
        ? 'Gateway Configured'
        : 'Manual / Bank Reference Verification Only (Payment gateway not configured)',
    },
  };
}

// ============================================================
// HEALTH & SYSTEM INTEGRATIONS
// ============================================================
apiRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: ORG_INFO.platformName,
    aiInitiative: ORG_INFO.aiInitiativeName,
    legalName: ORG_INFO.legalName,
    operatingName: ORG_INFO.operatingName,
    regNumber: ORG_INFO.regNumber,
    timestamp: new Date().toISOString(),
  });
});

apiRouter.get('/system/integrations', (_req, res) => {
  res.json(getIntegrationStatus());
});

// ============================================================
// AUTHENTICATION & SECURITY (SECTION 10 & 11)
// ============================================================
apiRouter.get('/auth/bootstrap-status', (_req, res) => {
  res.json({
    superAdminClaimed: isSuperAdminClaimed(),
    envAdminPasscodeConfigured: Boolean(process.env.ADMIN_PASSCODE),
    emailProviderConfigured: Boolean(process.env.EMAIL_PROVIDER_API_KEY),
  });
});

apiRouter.post('/auth/claim-super-admin', (req: AuthRequest, res) => {
  if (isSuperAdminClaimed()) {
    res.status(409).json({ error: 'Super Administrator account has already been claimed.' });
    return;
  }

  const { fullName, email, password, adminPasscode } = req.body as {
    fullName?: string;
    email?: string;
    password?: string;
    adminPasscode?: string;
  };

  if (process.env.ADMIN_PASSCODE && adminPasscode !== process.env.ADMIN_PASSCODE) {
    res.status(403).json({ error: 'Invalid administrator setup passcode.' });
    return;
  }

  if (!fullName || !email || !password || password.length < 8) {
    res.status(400).json({ error: 'Full name, valid email, and password (min 8 characters) are required.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const { hash, salt } = hashPassword(password);

  try {
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail) as { id: number } | undefined;
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const info = db
      .prepare(`
        INSERT INTO users (email, password_hash, password_salt, full_name, email_verified, privacy_consent_at)
        VALUES (?, ?, ?, ?, 1, datetime('now'))
      `)
      .run(normalizedEmail, hash, salt, fullName.trim());

    const userId = Number(info.lastInsertRowid);
    db.prepare('INSERT INTO user_profiles (user_id) VALUES (?)').run(userId);
    assignRoleToUser(userId, 'super_administrator', userId);
    assignRoleToUser(userId, 'member', userId);
    db.prepare(`
      INSERT INTO members (user_id, member_code, full_name, email, ministry_affiliation)
      VALUES (?, ?, ?, ?, 'Executive Governance')
    `).run(userId, `GOTHG-M-${String(userId).padStart(4, '0')}`, fullName.trim(), normalizedEmail);

    const session = createSessionForUser(userId, req);
    setSessionCookie(res, session.token);

    logAuditEvent({
      actorUserId: userId,
      actorEmail: normalizedEmail,
      action: 'SUPER_ADMIN_CLAIMED',
      targetType: 'user',
      targetId: userId,
      approvalStatus: 'Verified',
      ipAddress: req.ip,
    });

    const { roles, permissions } = getUserRolesAndPermissions(userId);
    res.status(201).json({
      token: session.token,
      user: {
        id: userId,
        email: normalizedEmail,
        fullName: fullName.trim(),
        emailVerified: true,
        mfaEnabled: false,
        roles,
        permissions,
      },
    });
  } catch (err) {
    console.error('Claim super admin failed:', err);
    res.status(500).json({ error: 'Failed to initialize Super Administrator account.' });
  }
});

apiRouter.post('/auth/register', (req: AuthRequest, res) => {
  const { fullName, email, password, privacyConsent, accountType } = req.body as {
    fullName?: string;
    email?: string;
    password?: string;
    privacyConsent?: boolean;
    accountType?: 'member' | 'student' | 'volunteer';
  };

  if (!fullName || !email || !password || password.length < 8) {
    res.status(400).json({ error: 'Full name, email, and password (min 8 characters) are required.' });
    return;
  }
  if (!privacyConsent) {
    res.status(400).json({ error: 'Consent to the Data Privacy Notice (RA 10173) is required to register.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const { hash, salt } = hashPassword(password);
  const verificationToken = crypto.randomBytes(16).toString('hex');
  const verificationHash = hashToken(verificationToken);

  try {
    const info = db
      .prepare(`
        INSERT INTO users (
          email, password_hash, password_salt, full_name,
          email_verified, email_verification_token_hash, privacy_consent_at
        ) VALUES (?, ?, ?, ?, 0, ?, datetime('now'))
      `)
      .run(normalizedEmail, hash, salt, fullName.trim(), verificationHash);

    const userId = Number(info.lastInsertRowid);
    db.prepare('INSERT INTO user_profiles (user_id) VALUES (?)').run(userId);

    const roleToAssign =
      accountType === 'student' ? 'student' : accountType === 'volunteer' ? 'volunteer' : 'member';
    assignRoleToUser(userId, roleToAssign, userId);

    db.prepare(`
      INSERT INTO members (user_id, member_code, full_name, email, ministry_affiliation)
      VALUES (?, ?, ?, ?, 'General Community')
    `).run(userId, `GOTHG-M-${String(userId).padStart(4, '0')}`, fullName.trim(), normalizedEmail);

    const session = createSessionForUser(userId, req);
    setSessionCookie(res, session.token);

    createNotification(
      userId,
      'Welcome to Grace of the Holy Garden Community',
      'Your account has been created. Please verify your email address in your Member Portal security settings.',
      'in_app',
    );

    logAuditEvent({
      actorUserId: userId,
      actorEmail: normalizedEmail,
      action: 'USER_REGISTERED',
      targetType: 'user',
      targetId: userId,
      evidence: { assignedRole: roleToAssign },
      ipAddress: req.ip,
    });

    const emailConfigured = Boolean(process.env.EMAIL_PROVIDER_API_KEY);
    const { roles, permissions } = getUserRolesAndPermissions(userId);

    res.status(201).json({
      token: session.token,
      emailVerificationStatus: emailConfigured ? 'Sent' : 'Not Sent (Email Provider Not Configured)',
      stagingVerificationCode: emailConfigured ? undefined : verificationToken,
      user: {
        id: userId,
        email: normalizedEmail,
        fullName: fullName.trim(),
        emailVerified: false,
        mfaEnabled: false,
        roles,
        permissions,
      },
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Registration failed.' });
  }
});

apiRouter.post('/auth/login', (req: AuthRequest, res) => {
  const { email, password, mfaCode } = req.body as {
    email?: string;
    password?: string;
    mfaCode?: string;
  };
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const userRow = toPlain(
    db.prepare('SELECT * FROM users WHERE email = ? AND deleted_at IS NULL').get(normalizedEmail) as
      | {
          id: number;
          email: string;
          password_hash: string;
          password_salt: string;
          full_name: string;
          email_verified: number;
          mfa_enabled: number;
          mfa_secret: string | null;
          status: string;
        }
      | undefined,
  );

  if (!userRow || !verifyPassword(password, userRow.password_hash, userRow.password_salt)) {
    logAuditEvent({
      actorEmail: normalizedEmail,
      action: 'LOGIN_FAILED',
      targetType: 'auth',
      approvalStatus: 'Rejected',
      ipAddress: req.ip,
    });
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (userRow.status !== 'Active') {
    res.status(403).json({ error: `Account is ${userRow.status}. Contact an administrator.` });
    return;
  }

  if (userRow.mfa_enabled) {
    if (!mfaCode || mfaCode !== userRow.mfa_secret) {
      res.status(202).json({
        mfaRequired: true,
        message: 'Multi-factor security code required.',
      });
      return;
    }
  }

  db.prepare("UPDATE users SET last_login_at = datetime('now') WHERE id = ?").run(userRow.id);
  const session = createSessionForUser(userRow.id, req);
  setSessionCookie(res, session.token);

  logAuditEvent({
    actorUserId: userRow.id,
    actorEmail: userRow.email,
    action: 'LOGIN_SUCCESS',
    targetType: 'session',
    targetId: session.sessionId,
    ipAddress: req.ip,
  });

  const { roles, permissions } = getUserRolesAndPermissions(userRow.id);
  res.json({
    token: session.token,
    user: {
      id: userRow.id,
      email: userRow.email,
      fullName: userRow.full_name,
      emailVerified: Boolean(userRow.email_verified),
      mfaEnabled: Boolean(userRow.mfa_enabled),
      roles,
      permissions,
    },
  });
});

apiRouter.post('/auth/logout', requireAuth, (req: AuthRequest, res) => {
  if (req.authUser) {
    db.prepare("UPDATE sessions SET revoked_at = datetime('now') WHERE id = ?").run(req.authUser.sessionId);
    logAuditEvent({
      actorUserId: req.authUser.id,
      actorEmail: req.authUser.email,
      action: 'LOGOUT',
      targetType: 'session',
      targetId: req.authUser.sessionId,
      ipAddress: req.ip,
    });
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

apiRouter.get('/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.authUser });
});

apiRouter.post('/auth/verify-email', requireAuth, (req: AuthRequest, res) => {
  const { token } = req.body as { token?: string };
  if (!token) {
    res.status(400).json({ error: 'Verification token is required.' });
    return;
  }
  const userRow = toPlain(
    db.prepare('SELECT email_verification_token_hash FROM users WHERE id = ?').get(req.authUser!.id) as {
      email_verification_token_hash: string | null;
    },
  );
  if (!userRow?.email_verification_token_hash || hashToken(token.trim()) !== userRow.email_verification_token_hash) {
    res.status(400).json({ error: 'Invalid verification token.' });
    return;
  }
  db.prepare("UPDATE users SET email_verified = 1, email_verification_token_hash = NULL, updated_at = datetime('now') WHERE id = ?").run(
    req.authUser!.id,
  );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'EMAIL_VERIFIED',
    targetType: 'user',
    targetId: req.authUser!.id,
    ipAddress: req.ip,
  });
  res.json({ ok: true, emailVerified: true });
});

apiRouter.post('/auth/forgot-password', (req, res) => {
  const { email } = req.body as { email?: string };
  if (!email) {
    res.status(400).json({ error: 'Email is required.' });
    return;
  }
  const normalizedEmail = email.trim().toLowerCase();
  const userRow = db.prepare('SELECT id FROM users WHERE email = ? AND deleted_at IS NULL').get(normalizedEmail) as
    | { id: number }
    | undefined;

  let stagingResetToken: string | undefined;
  if (userRow) {
    const rawToken = crypto.randomBytes(16).toString('hex');
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    db.prepare('UPDATE users SET password_reset_token_hash = ?, password_reset_expires_at = ? WHERE id = ?').run(
      tokenHash,
      expiresAt,
      userRow.id,
    );
    if (!process.env.EMAIL_PROVIDER_API_KEY) {
      stagingResetToken = rawToken;
    }
    logAuditEvent({
      actorUserId: userRow.id,
      actorEmail: normalizedEmail,
      action: 'PASSWORD_RESET_REQUESTED',
      targetType: 'user',
      targetId: userRow.id,
      ipAddress: req.ip,
    });
  }

  res.json({
    ok: true,
    emailDelivered: Boolean(process.env.EMAIL_PROVIDER_API_KEY),
    message: process.env.EMAIL_PROVIDER_API_KEY
      ? 'If that email exists, password reset instructions have been sent.'
      : 'Email provider is not configured. Staging reset token generated for authorized testing only.',
    stagingResetToken,
  });
});

apiRouter.post('/auth/reset-password', (req, res) => {
  const { email, token, newPassword } = req.body as { email?: string; token?: string; newPassword?: string };
  if (!email || !token || !newPassword || newPassword.length < 8) {
    res.status(400).json({ error: 'Email, reset token, and new password (min 8 chars) are required.' });
    return;
  }
  const userRow = toPlain(
    db
      .prepare('SELECT id, password_reset_token_hash, password_reset_expires_at FROM users WHERE email = ? AND deleted_at IS NULL')
      .get(email.trim().toLowerCase()) as
      | { id: number; password_reset_token_hash: string | null; password_reset_expires_at: string | null }
      | undefined,
  );

  if (
    !userRow ||
    !userRow.password_reset_token_hash ||
    hashToken(token.trim()) !== userRow.password_reset_token_hash ||
    !userRow.password_reset_expires_at ||
    new Date(userRow.password_reset_expires_at).getTime() < Date.now()
  ) {
    res.status(400).json({ error: 'Invalid or expired reset token.' });
    return;
  }

  const { hash, salt } = hashPassword(newPassword);
  db.prepare(
    "UPDATE users SET password_hash = ?, password_salt = ?, password_reset_token_hash = NULL, password_reset_expires_at = NULL, updated_at = datetime('now') WHERE id = ?",
  ).run(hash, salt, userRow.id);
  db.prepare("UPDATE sessions SET revoked_at = datetime('now') WHERE user_id = ?").run(userRow.id);

  logAuditEvent({
    actorUserId: userRow.id,
    actorEmail: email.trim().toLowerCase(),
    action: 'PASSWORD_RESET_COMPLETED',
    targetType: 'user',
    targetId: userRow.id,
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.get('/auth/sessions', requireAuth, (req: AuthRequest, res) => {
  const sessions = toPlainList(
    db
      .prepare(`
        SELECT id, user_agent, ip_address, expires_at, revoked_at, created_at
        FROM sessions
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 20
      `)
      .all(req.authUser!.id),
  );
  res.json({ sessions, currentSessionId: req.authUser!.sessionId });
});

apiRouter.post('/auth/sessions/:id/revoke', requireAuth, (req: AuthRequest, res) => {
  const sessionId = Number(req.params.id);
  db.prepare("UPDATE sessions SET revoked_at = datetime('now') WHERE id = ? AND user_id = ?").run(
    sessionId,
    req.authUser!.id,
  );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'SESSION_REVOKED',
    targetType: 'session',
    targetId: sessionId,
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.post('/auth/mfa', requireAuth, (req: AuthRequest, res) => {
  const { enable, securityPin } = req.body as { enable?: boolean; securityPin?: string };
  if (enable) {
    if (!securityPin || securityPin.length < 6) {
      res.status(400).json({ error: 'Provide at least a 6-character MFA security code to enable MFA.' });
      return;
    }
    db.prepare("UPDATE users SET mfa_enabled = 1, mfa_secret = ?, updated_at = datetime('now') WHERE id = ?").run(
      securityPin,
      req.authUser!.id,
    );
  } else {
    db.prepare("UPDATE users SET mfa_enabled = 0, mfa_secret = NULL, updated_at = datetime('now') WHERE id = ?").run(
      req.authUser!.id,
    );
  }
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: enable ? 'MFA_ENABLED' : 'MFA_DISABLED',
    targetType: 'user',
    targetId: req.authUser!.id,
    ipAddress: req.ip,
  });
  res.json({ ok: true, mfaEnabled: Boolean(enable) });
});

apiRouter.post('/auth/reauthenticate', requireAuth, (req: AuthRequest, res) => {
  const { password } = req.body as { password?: string };
  if (!password) {
    res.status(400).json({ error: 'Password is required.' });
    return;
  }
  const row = toPlain(
    db.prepare('SELECT password_hash, password_salt FROM users WHERE id = ?').get(req.authUser!.id) as {
      password_hash: string;
      password_salt: string;
    },
  );
  if (!verifyPassword(password, row.password_hash, row.password_salt)) {
    res.status(401).json({ error: 'Password verification failed.' });
    return;
  }
  db.prepare("UPDATE sessions SET last_reauthenticated_at = datetime('now') WHERE id = ?").run(req.authUser!.sessionId);
  res.json({ ok: true, reauthenticatedAt: new Date().toISOString() });
});

// ============================================================
// PUBLIC PORTAL ENDPOINTS (VERIFIED DB METRICS ONLY)
// ============================================================
apiRouter.get('/public/summary', (_req, res) => {
  const org = toPlain(db.prepare('SELECT * FROM organizations LIMIT 1').get());
  const divisions = toPlainList(db.prepare('SELECT * FROM program_divisions ORDER BY id ASC').all());
  const metrics = toPlain(
    db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM members WHERE membership_status = 'Active') AS registeredMembers,
          (SELECT COUNT(*) FROM volunteers WHERE status = 'Active') AS activeVolunteers,
          (SELECT COUNT(*) FROM programs WHERE deleted_at IS NULL AND status IN ('Active', 'Approved')) AS activePrograms,
          (SELECT COUNT(*) FROM events WHERE status != 'Cancelled') AS scheduledEvents,
          (SELECT COUNT(*) FROM courses WHERE status = 'Open') AS openCourses,
          (SELECT COUNT(*) FROM partnerships WHERE status = 'Active') AS activePartnerships,
          (SELECT COALESCE(SUM(amount_php), 0) FROM donations WHERE status = 'Verified') AS verifiedDonationsPhp,
          (SELECT COALESCE(SUM(hours), 0) FROM volunteer_hours WHERE verified_at IS NOT NULL) AS verifiedVolunteerHours
      `)
      .get(),
  );
  res.json({ organization: org, divisions, metrics });
});

apiRouter.get('/public/sdgs', (_req, res) => {
  const sdgs = toPlainList(db.prepare('SELECT * FROM sdgs ORDER BY sdg_number ASC').all()).map((s: any) => {
    const targets = toPlainList(db.prepare('SELECT * FROM sdg_targets WHERE sdg_number = ? ORDER BY target_code ASC').all(s.sdg_number));
    const publicProgramsCount = (
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM programs WHERE deleted_at IS NULL AND is_public = 1 AND status IN ('Active', 'Approved', 'Completed') AND (primary_sdg = ? OR sdg_numbers_json LIKE ?)",
        )
        .get(s.sdg_number, `%${s.sdg_number}%`) as { cnt: number }
    ).cnt;
    const templateCount = (
      db
        .prepare('SELECT COUNT(*) AS cnt FROM programs WHERE deleted_at IS NULL AND primary_sdg = ?')
        .get(s.sdg_number) as { cnt: number }
    ).cnt;
    return {
      ...s,
      focusAreas: JSON.parse(s.focus_areas_json || '[]'),
      targets,
      publicProgramsCount,
      templateCount,
    };
  });
  const aiCategories = AI_DEVELOPMENT_PROGRAM_CATEGORIES;
  res.json({ sdgs, aiCategories });
});

apiRouter.get('/public/programs', (req, res) => {
  const divisionId = req.query.divisionId ? Number(req.query.divisionId) : null;
  const sdg = req.query.sdg ? Number(req.query.sdg) : null;
  const aiOnly = req.query.aiOnly === 'true';
  const sector = req.query.sector ? String(req.query.sector) : null;
  const q = req.query.q ? String(req.query.q).trim().toLowerCase() : null;

  const allPublic = toPlainList(
    db
      .prepare(`
        SELECT p.id, p.program_code, p.title, p.division_id, pd.name AS division_name,
               p.description, p.executive_summary, p.objectives, p.target_beneficiaries,
               p.geographic_coverage, p.coordinator_name, p.start_date, p.end_date,
               p.status, p.performance_indicator, p.primary_sdg, p.sdg_numbers_json,
               p.sdg_targets_json, p.sector_category, p.is_ai_innovation, p.ai_category,
               p.proposed_funding_sources, p.implementation_timeline
        FROM programs p
        JOIN program_divisions pd ON pd.id = p.division_id
        WHERE p.deleted_at IS NULL AND p.is_public = 1 AND p.status IN ('Active', 'Approved', 'Completed')
        ORDER BY p.primary_sdg ASC, p.created_at DESC
      `)
      .all(),
  );

  const filtered = allPublic.filter((p: any) => {
    if (divisionId && Number(p.division_id) !== divisionId) return false;
    if (sdg) {
      let nums: number[] = [];
      try {
        nums = JSON.parse(p.sdg_numbers_json || '[]');
      } catch {
        nums = [];
      }
      if (Number(p.primary_sdg) !== sdg && !nums.includes(sdg)) return false;
    }
    if (aiOnly && !p.is_ai_innovation) return false;
    if (sector && sector !== 'ALL' && p.sector_category !== sector) return false;
    if (q) {
      const hay = `${p.title} ${p.description} ${p.executive_summary} ${p.program_code} ${p.ai_category || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const pendingReviewTemplates = (
    db.prepare("SELECT COUNT(*) AS cnt FROM programs WHERE deleted_at IS NULL AND is_public = 0").get() as { cnt: number }
  ).cnt;

  res.json({ programs: filtered, pendingReviewTemplates });
});

apiRouter.get('/public/programs/:id', (req, res) => {
  const prog = toPlain(
    db
      .prepare(`
        SELECT p.*, pd.name AS division_name
        FROM programs p
        JOIN program_divisions pd ON pd.id = p.division_id
        WHERE p.id = ? AND p.deleted_at IS NULL AND p.is_public = 1 AND p.status IN ('Active', 'Approved', 'Completed')
      `)
      .get(Number(req.params.id)),
  );
  if (!prog) {
    res.status(404).json({ error: 'Public approved program not found.' });
    return;
  }
  const objectives = toPlainList(db.prepare('SELECT * FROM program_objectives WHERE program_id = ?').all(Number(req.params.id)));
  const indicators = toPlainList(
    db
      .prepare('SELECT id, indicator_name, unit, planned_target, reported_value, verified_value, verification_status, sdg_number FROM program_indicators WHERE program_id = ?')
      .all(Number(req.params.id)),
  );
  res.json({ program: prog, objectives, indicators });
});

apiRouter.get('/public/sustainable-portfolio', (_req, res) => {
  const rows = toPlainList(
    db
      .prepare(`
        SELECT p.*, pd.name AS division_name
        FROM programs p
        JOIN program_divisions pd ON pd.id = p.division_id
        WHERE p.deleted_at IS NULL AND p.is_sdg_portfolio = 1 AND p.is_public = 1
        ORDER BY p.is_additional_initiative ASC, p.id ASC
      `)
      .all(),
  );

  const getObjs = db.prepare('SELECT * FROM program_objectives WHERE program_id = ? ORDER BY id ASC');
  const getInds = db.prepare(
    'SELECT id, indicator_name, unit, planned_target, reported_value, verified_value, verification_status, sdg_number FROM program_indicators WHERE program_id = ? ORDER BY id ASC',
  );

  const programs = rows.map((p: any) => ({
    ...p,
    objectivesList: toPlainList(getObjs.all(p.id)),
    indicatorsList: toPlainList(getInds.all(p.id)),
  }));

  const pendingReviewTemplates = (
    db.prepare('SELECT COUNT(*) AS cnt FROM programs WHERE deleted_at IS NULL AND is_public = 0').get() as { cnt: number }
  ).cnt;

  res.json({ programs, pendingReviewTemplates, sdgs: SDG_GOALS });
});

apiRouter.get('/public/program-images/:filename', (req, res) => {
  const safeName = path.basename(String(req.params.filename || ''));
  if (!safeName || !/^[a-zA-Z0-9._-]+$/.test(safeName)) {
    res.status(400).json({ error: 'Invalid image filename.' });
    return;
  }
  const baseDir = path.resolve(process.cwd(), 'data', 'program-images');
  const targetPath = path.resolve(baseDir, safeName);
  if (!targetPath.startsWith(baseDir + path.sep) || !fs.existsSync(targetPath)) {
    res.status(404).json({ error: 'Program image not found.' });
    return;
  }
  const ext = path.extname(safeName).toLowerCase();
  const mime =
    ext === '.png'
      ? 'image/png'
      : ext === '.webp'
        ? 'image/webp'
        : 'image/jpeg';
  res.setHeader('Content-Type', mime);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  fs.createReadStream(targetPath).pipe(res);
});

apiRouter.get('/public/events', (_req, res) => {
  const rows = toPlainList(
    db
      .prepare(`
        SELECT e.*, pd.name AS division_name,
               (SELECT COUNT(*) FROM event_registrations er WHERE er.event_id = e.id) AS registered_count
        FROM events e
        JOIN program_divisions pd ON pd.id = e.division_id
        ORDER BY e.event_date ASC
      `)
      .all(),
  );
  res.json({ events: rows });
});

apiRouter.get('/public/courses', (_req, res) => {
  const rows = toPlainList(
    db
      .prepare(`
        SELECT c.*,
               (SELECT COUNT(*) FROM course_enrollments ce WHERE ce.course_id = c.id) AS enrolled_count
        FROM courses c
        ORDER BY c.created_at DESC
      `)
      .all(),
  );
  res.json({ courses: rows });
});

apiRouter.get('/public/announcements', (_req, res) => {
  const rows = toPlainList(
    db
      .prepare(`
        SELECT a.*, pd.name AS division_name
        FROM announcements a
        JOIN program_divisions pd ON pd.id = a.division_id
        WHERE a.status = 'Published' AND a.is_public = 1
        ORDER BY a.published_at DESC
      `)
      .all(),
  );
  const media = toPlainList(
    db
      .prepare(`
        SELECT m.*, pd.name AS division_name
        FROM media_assets m
        JOIN program_divisions pd ON pd.id = m.division_id
        WHERE m.status = 'Published'
        ORDER BY m.published_at DESC
      `)
      .all(),
  );
  res.json({ announcements: rows, mediaAssets: media });
});

const ALLOWED_GALLERY_CATEGORIES = new Set([
  'community-outreach',
  'livelihood-production',
  'training-education',
  'cooperative-activities',
  'community-gatherings',
]);

const GALLERY_MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function hasValidImageSignature(buf: Buffer, mimeType: string): boolean {
  if (buf.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

apiRouter.get('/public/gallery', (_req, res) => {
  const rows = toPlainList(
    db
      .prepare(`
        SELECT id, slug, title, caption, alt_text, category, year, location, relative_src, created_at
        FROM community_gallery_photos
        ORDER BY id DESC
      `)
      .all(),
  );
  const photos = rows.map((row: any) => ({
    id: row.slug,
    dbId: row.id,
    src: row.relative_src,
    title: row.title,
    caption: row.caption,
    alt: row.alt_text,
    category: row.category,
    year: row.year || undefined,
    location: row.location || undefined,
    sourceType: 'historical-original' as const,
  }));
  res.json({ photos });
});

apiRouter.post('/gallery/upload', requirePermission('admin.portal.view'), (req: AuthRequest, res) => {
  try {
    const title = String(req.body?.title || '').trim();
    const caption = String(req.body?.caption || '').trim();
    const altText = String(req.body?.alt || caption).trim();
    const category = String(req.body?.category || '').trim();
    const year = req.body?.year ? String(req.body.year).trim().slice(0, 32) : null;
    const location = req.body?.location ? String(req.body.location).trim().slice(0, 120) : null;
    const mimeType = String(req.body?.mimeType || '').trim().toLowerCase();
    const base64Data = String(req.body?.base64Data || '');

    if (!title || !caption) {
      return res.status(400).json({ error: 'Title and factual caption are required.' });
    }
    if (!ALLOWED_GALLERY_CATEGORIES.has(category)) {
      return res.status(400).json({ error: 'Invalid gallery category.' });
    }
    const ext = GALLERY_MIME_EXT[mimeType];
    if (!ext) {
      return res.status(400).json({ error: 'Only original JPEG, PNG, or WebP photographs are supported.' });
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) {
      return res.status(400).json({ error: 'Photograph size must be between 1 byte and 10 MB.' });
    }
    if (!hasValidImageSignature(buffer, mimeType)) {
      return res.status(400).json({ error: 'Uploaded file does not match a valid JPEG, PNG, or WebP image.' });
    }

    const checksum = crypto.createHash('sha256').update(buffer).digest('hex');
    const safeSlug = `photo-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const targetDir = path.resolve(process.cwd(), 'public', 'gallery', category);
    fs.mkdirSync(targetDir, { recursive: true });
    const fileName = `${safeSlug}${ext}`;
    const targetFile = path.join(targetDir, fileName);
    fs.writeFileSync(targetFile, buffer);

    const relativeSrc = `gallery/${category}/${fileName}`;
    const info = db
      .prepare(`
        INSERT INTO community_gallery_photos
          (slug, title, caption, alt_text, category, year, location, relative_src, mime_type, size_bytes, checksum_sha256, uploaded_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        safeSlug,
        title.slice(0, 160),
        caption.slice(0, 600),
        altText.slice(0, 300),
        category,
        year,
        location,
        relativeSrc,
        mimeType,
        buffer.length,
        checksum,
        req.authUser?.id ?? null,
      );

    logAuditEvent({
      actorUserId: req.authUser?.id,
      actorEmail: req.authUser?.email,
      action: 'gallery.photo.uploaded',
      targetType: 'community_gallery_photo',
      targetId: String(info.lastInsertRowid),
      evidence: { category, relativeSrc, checksum },
    });

    res.status(201).json({
      id: safeSlug,
      src: relativeSrc,
      title,
      category,
    });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to save original photograph.' });
  }
});

apiRouter.get('/public/ministries', (_req, res) => {
  const rows = toPlainList(db.prepare('SELECT * FROM ministries ORDER BY id ASC').all());
  res.json({ ministries: rows });
});

apiRouter.get('/public/campaigns', (_req, res) => {
  const rows = toPlainList(
    db
      .prepare(`
        SELECT dc.*,
               COALESCE((SELECT SUM(d.amount_php) FROM donations d WHERE d.campaign_id = dc.id AND d.status = 'Verified'), 0) AS verified_raised_php
        FROM donation_campaigns dc
        ORDER BY dc.created_at DESC
      `)
      .all(),
  );
  res.json({ campaigns: rows });
});

apiRouter.get('/public/partnerships', (_req, res) => {
  const rows = toPlainList(
    db
      .prepare(`
        SELECT id, organization_name, partner_type, division_id, moa_status, status, created_at
        FROM partnerships
        WHERE status IN ('Active', 'MoA Signed')
        ORDER BY created_at DESC
      `)
      .all(),
  );
  res.json({ partnerships: rows });
});

apiRouter.get('/public/funding', (_req, res) => {
  const opportunities = toPlainList(
    db
      .prepare(`
        SELECT fo.*, pd.name AS division_name
        FROM funding_opportunities fo
        LEFT JOIN program_divisions pd ON pd.id = fo.division_id
        ORDER BY fo.created_at DESC
      `)
      .all(),
  );
  const summary = toPlain(
    db
      .prepare(`
        SELECT
          COALESCE((SELECT SUM(potential_amount_php) FROM funding_opportunities), 0) AS potential_php,
          COALESCE((SELECT SUM(requested_amount_php) FROM funding_applications WHERE stage IN ('Submitted', 'Under Review')), 0) AS submitted_php,
          COALESCE((SELECT SUM(approved_amount_php) FROM funding_applications WHERE stage IN ('Approved', 'Completed')), 0) AS approved_php,
          COALESCE((SELECT SUM(received_amount_php) FROM funding_applications), 0) AS received_php
      `)
      .get(),
  );
  res.json({ opportunities, summary });
});

apiRouter.get('/public/resources', (_req, res) => {
  const docs = toPlainList(
    db
      .prepare(`
        SELECT id, title, category, division_id, original_filename, mime_type, size_bytes, version, created_at
        FROM documents
        WHERE is_public = 1
        ORDER BY created_at DESC
      `)
      .all(),
  );
  res.json({ resources: docs });
});

apiRouter.post('/public/contact', (req, res) => {
  const { fullName, email, subject, message } = req.body as {
    fullName?: string;
    email?: string;
    subject?: string;
    message?: string;
  };
  if (!fullName || !email || !subject || !message) {
    res.status(400).json({ error: 'All contact inquiry fields are required.' });
    return;
  }
  const info = db
    .prepare('INSERT INTO contact_inquiries (full_name, email, subject, message) VALUES (?, ?, ?, ?)')
    .run(fullName.trim(), email.trim().toLowerCase(), subject.trim(), message.trim());
  logAuditEvent({
    actorEmail: email.trim().toLowerCase(),
    action: 'CONTACT_INQUIRY_SUBMITTED',
    targetType: 'contact_inquiry',
    targetId: Number(info.lastInsertRowid),
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.post('/public/privacy-request', (req: AuthRequest, res) => {
  const { requesterName, requesterEmail, requestType, details } = req.body as {
    requesterName?: string;
    requesterEmail?: string;
    requestType?: string;
    details?: string;
  };
  if (!requesterName || !requesterEmail || !requestType || !details) {
    res.status(400).json({ error: 'Name, email, request type, and details are required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO data_subject_requests (user_id, requester_name, requester_email, request_type, details)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(
      req.authUser?.id ?? null,
      requesterName.trim(),
      requesterEmail.trim().toLowerCase(),
      requestType.trim(),
      details.trim(),
    );
  logAuditEvent({
    actorUserId: req.authUser?.id ?? null,
    actorEmail: requesterEmail.trim().toLowerCase(),
    action: 'RA10173_DSR_SUBMITTED',
    targetType: 'data_subject_request',
    targetId: Number(info.lastInsertRowid),
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.post('/public/volunteer-register', (req: AuthRequest, res) => {
  const { fullName, email, phone, skills, availability, preferredDivisionId, consent } = req.body as {
    fullName?: string;
    email?: string;
    phone?: string;
    skills?: string;
    availability?: string;
    preferredDivisionId?: number;
    consent?: boolean;
  };
  if (!fullName || !email || !skills || !availability || !consent) {
    res.status(400).json({ error: 'Name, email, skills, availability, and RA 10173 privacy consent are required.' });
    return;
  }
  const normalizedEmail = email.trim().toLowerCase();
  const info = db
    .prepare(`
      INSERT INTO volunteers (user_id, full_name, email, phone, skills, availability, preferred_division_id)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(email) DO UPDATE SET
        full_name = excluded.full_name,
        phone = excluded.phone,
        skills = excluded.skills,
        availability = excluded.availability,
        preferred_division_id = excluded.preferred_division_id,
        updated_at = datetime('now')
    `)
    .run(
      req.authUser?.id ?? null,
      fullName.trim(),
      normalizedEmail,
      phone?.trim() || null,
      skills.trim(),
      availability.trim(),
      preferredDivisionId || 2,
    );
  logAuditEvent({
    actorUserId: req.authUser?.id ?? null,
    actorEmail: normalizedEmail,
    action: 'VOLUNTEER_REGISTERED',
    targetType: 'volunteer',
    targetId: Number(info.lastInsertRowid),
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

// ============================================================
// MEMBER PORTAL (STRICTLY OWN RECORDS UNLESS AUTHORIZED)
// ============================================================
apiRouter.get('/member/dashboard', requireAuth, (req: AuthRequest, res) => {
  const user = req.authUser!;
  const profile = toPlain(db.prepare('SELECT * FROM user_profiles WHERE user_id = ?').get(user.id));
  const membership = toPlain(db.prepare('SELECT * FROM members WHERE user_id = ?').get(user.id));
  const eventRegs = toPlainList(
    db
      .prepare(`
        SELECT er.*, e.title AS event_title, e.event_date, e.start_time, e.location
        FROM event_registrations er
        JOIN events e ON e.id = er.event_id
        WHERE er.user_id = ? OR er.attendee_email = ?
        ORDER BY e.event_date ASC
      `)
      .all(user.id, user.email),
  );
  const programRegs = toPlainList(
    db
      .prepare(`
        SELECT pp.*, p.title AS program_title, p.program_code, p.status AS program_status
        FROM program_participants pp
        JOIN programs p ON p.id = pp.program_id
        WHERE pp.user_id = ? OR pp.participant_email = ?
      `)
      .all(user.id, user.email),
  );
  const enrollments = toPlainList(
    db
      .prepare(`
        SELECT ce.*, c.title AS course_title, c.course_code, c.schedule
        FROM course_enrollments ce
        JOIN courses c ON c.id = ce.course_id
        WHERE ce.user_id = ? OR ce.student_email = ?
      `)
      .all(user.id, user.email),
  );
  const certificates = toPlainList(
    db
      .prepare('SELECT * FROM certificates WHERE user_id = ? OR recipient_email = ? ORDER BY issued_at DESC')
      .all(user.id, user.email),
  );
  const prayerRequests = toPlainList(
    db
      .prepare('SELECT * FROM prayer_requests WHERE user_id = ? ORDER BY created_at DESC')
      .all(user.id),
  );
  const assistanceRequests = toPlainList(
    db
      .prepare('SELECT * FROM community_assistance_requests WHERE user_id = ? ORDER BY created_at DESC')
      .all(user.id),
  );
  const donations = toPlainList(
    db
      .prepare('SELECT * FROM donations WHERE user_id = ? OR donor_email = ? ORDER BY created_at DESC')
      .all(user.id, user.email),
  );
  const volunteerRecord = toPlain(
    db.prepare('SELECT * FROM volunteers WHERE user_id = ? OR email = ?').get(user.id, user.email),
  ) as { id: number } | undefined;
  const volunteerHours = volunteerRecord
    ? toPlainList(db.prepare('SELECT * FROM volunteer_hours WHERE volunteer_id = ? ORDER BY activity_date DESC').all(volunteerRecord.id))
    : [];
  const notifications = toPlainList(
    db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30').all(user.id),
  );

  res.json({
    profile,
    membership,
    eventRegistrations: eventRegs,
    programRegistrations: programRegs,
    courseEnrollments: enrollments,
    certificates,
    prayerRequests,
    assistanceRequests,
    donations,
    volunteerRecord: volunteerRecord || null,
    volunteerHours,
    notifications,
  });
});

apiRouter.put('/member/profile', requireAuth, (req: AuthRequest, res) => {
  const { fullName, phone, address, city, emergencyContact, bio, skills, availability } = req.body as Record<
    string,
    string | undefined
  >;
  if (fullName && fullName.trim().length >= 2) {
    db.prepare("UPDATE users SET full_name = ?, updated_at = datetime('now') WHERE id = ?").run(
      fullName.trim(),
      req.authUser!.id,
    );
    db.prepare("UPDATE members SET full_name = ?, updated_at = datetime('now') WHERE user_id = ?").run(
      fullName.trim(),
      req.authUser!.id,
    );
  }
  db.prepare(`
    INSERT INTO user_profiles (user_id, phone, address, city, emergency_contact, bio, skills, availability, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    ON CONFLICT(user_id) DO UPDATE SET
      phone = excluded.phone,
      address = excluded.address,
      city = excluded.city,
      emergency_contact = excluded.emergency_contact,
      bio = excluded.bio,
      skills = excluded.skills,
      availability = excluded.availability,
      updated_at = datetime('now')
  `).run(
    req.authUser!.id,
    phone || null,
    address || null,
    city || null,
    emergencyContact || null,
    bio || null,
    skills || null,
    availability || null,
  );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'MEMBER_PROFILE_UPDATED',
    targetType: 'user_profile',
    targetId: req.authUser!.id,
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.post('/member/notifications/:id/read', requireAuth, (req: AuthRequest, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    Number(req.params.id),
    req.authUser!.id,
  );
  res.json({ ok: true });
});

// ============================================================
// DIVISION 1: FAITH & WORSHIP (MINISTRIES & PRIVATE PRAYER)
// ============================================================
apiRouter.post('/ministries', requirePermission('programs.create'), (req: AuthRequest, res) => {
  const { name, schedule, location, leaderName, description } = req.body as Record<string, string | undefined>;
  if (!name || !schedule || !location || !leaderName || !description) {
    res.status(400).json({ error: 'All ministry fields are required.' });
    return;
  }
  const info = db
    .prepare('INSERT INTO ministries (name, schedule, location, leader_name, description) VALUES (?, ?, ?, ?, ?)')
    .run(name.trim(), schedule.trim(), location.trim(), leaderName.trim(), description.trim());
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.post('/prayer-requests', (req: AuthRequest, res) => {
  const { requesterName, requesterEmail, requestCategory, content } = req.body as {
    requesterName?: string;
    requesterEmail?: string;
    requestCategory?: string;
    content?: string;
  };
  if (!requesterName || !content) {
    res.status(400).json({ error: 'Name and prayer or pastoral care request details are required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO prayer_requests (user_id, requester_name, requester_email, request_category, content, is_private)
      VALUES (?, ?, ?, ?, ?, 1)
    `)
    .run(
      req.authUser?.id ?? null,
      requesterName.trim(),
      requesterEmail?.trim().toLowerCase() || req.authUser?.email || null,
      requestCategory?.trim() || 'Prayer Request',
      content.trim(),
    );
  logAuditEvent({
    actorUserId: req.authUser?.id ?? null,
    actorEmail: req.authUser?.email || requesterEmail || null,
    action: 'PRAYER_REQUEST_SUBMITTED',
    targetType: 'prayer_request',
    targetId: Number(info.lastInsertRowid),
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.get('/prayer-requests', requirePermission('ministries.pastoral.view'), (req: AuthRequest, res) => {
  const rows = toPlainList(db.prepare('SELECT * FROM prayer_requests ORDER BY created_at DESC').all());
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'PASTORAL_RECORDS_ACCESSED',
    targetType: 'prayer_requests',
    ipAddress: req.ip,
  });
  res.json({ prayerRequests: rows });
});

apiRouter.patch('/prayer-requests/:id', requirePermission('ministries.pastoral.view'), (req: AuthRequest, res) => {
  const { status, pastoralNotes } = req.body as { status?: string; pastoralNotes?: string };
  db.prepare(`
    UPDATE prayer_requests
    SET status = COALESCE(?, status),
        pastoral_notes = COALESCE(?, pastoral_notes),
        assigned_pastor_id = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(status || null, pastoralNotes || null, req.authUser!.id, Number(req.params.id));
  res.json({ ok: true });
});

// ============================================================
// PROGRAM MANAGEMENT SYSTEM (SECTION 14)
// ============================================================
apiRouter.get('/programs', requirePermission('admin.portal.view'), (_req, res) => {
  const rows = toPlainList(
    db
      .prepare(`
        SELECT p.*, pd.name AS division_name,
               (SELECT COUNT(*) FROM program_participants pp WHERE pp.program_id = p.id) AS participant_count,
               (SELECT COUNT(*) FROM program_milestones pm WHERE pm.program_id = p.id) AS milestone_count,
               (SELECT COUNT(*) FROM program_tasks pt WHERE pt.program_id = p.id) AS task_count
        FROM programs p
        JOIN program_divisions pd ON pd.id = p.division_id
        WHERE p.deleted_at IS NULL
        ORDER BY p.is_template ASC, p.primary_sdg ASC, p.id ASC
      `)
      .all(),
  );
  const categories = toPlainList(db.prepare('SELECT * FROM program_categories ORDER BY is_ai_category ASC, name ASC').all());
  res.json({ programs: rows, categories, sdgs: SDG_GOALS });
});

apiRouter.get('/programs/:id/full', requirePermission('admin.portal.view'), (req, res) => {
  const programId = Number(req.params.id);
  const program = toPlain(
    db
      .prepare(`
        SELECT p.*, pd.name AS division_name
        FROM programs p
        JOIN program_divisions pd ON pd.id = p.division_id
        WHERE p.id = ? AND p.deleted_at IS NULL
      `)
      .get(programId),
  );
  if (!program) {
    res.status(404).json({ error: 'Program not found.' });
    return;
  }
  const objectives = toPlainList(db.prepare('SELECT * FROM program_objectives WHERE program_id = ? ORDER BY id ASC').all(programId));
  const indicators = toPlainList(db.prepare('SELECT * FROM program_indicators WHERE program_id = ? ORDER BY id ASC').all(programId));
  const milestones = toPlainList(db.prepare('SELECT * FROM program_milestones WHERE program_id = ? ORDER BY due_date ASC, id ASC').all(programId));
  const tasks = toPlainList(db.prepare('SELECT * FROM program_tasks WHERE program_id = ? ORDER BY id ASC').all(programId));
  const budgets = toPlainList(db.prepare('SELECT * FROM program_budgets WHERE program_id = ? ORDER BY id ASC').all(programId));
  const enrollmentsCount = (
    db.prepare('SELECT COUNT(*) AS cnt FROM beneficiary_enrollments WHERE program_id = ?').get(programId) as { cnt: number }
  ).cnt;
  const fundingMatches = evaluateFundingMatches({ programId, limit: 8 });

  res.json({
    program,
    objectives,
    indicators,
    milestones,
    tasks,
    budgets,
    enrollmentsCount,
    fundingMatches,
  });
});

apiRouter.post('/programs', requirePermission('programs.create'), (req: AuthRequest, res) => {
  const body = req.body as Record<string, any>;
  const {
    title,
    divisionId,
    description,
    objectives,
    targetBeneficiaries,
    coordinatorName,
    budgetPhp,
    fundingSource,
    startDate,
    endDate,
    performanceIndicator,
    executiveSummary,
    geographicCoverage,
    communityNeeds,
    primarySdg,
    sdgNumbers,
    sdgTargets,
    secondaryDivisions,
    potentialPartners,
    estimatedBudgetPhp,
    proposedFundingSources,
    implementationTimeline,
    expectedOutputs,
    expectedOutcomes,
    impactIndicators,
    meFramework,
    sustainabilityStrategy,
    riskAssessment,
    requiredApprovals,
    fundingEligibilityStatus,
    sectorCategory,
    isAiInnovation,
    aiCategory,
    imageUrl,
    programNumber,
    developmentProblem,
    proposedSolution,
    proposedActivities,
    potentialFundingThemes,
    partnershipOpportunities,
    projectLocation,
    projectDuration,
    indicativeBudgetLabel,
    projectReadiness,
    isSdgPortfolio,
    isAdditionalInitiative,
  } = body;

  if (!title || !divisionId || !description || !objectives || !targetBeneficiaries) {
    res.status(400).json({ error: 'Title, division, description, objectives, and target beneficiaries are required.' });
    return;
  }

  const primarySdgNum = Math.max(1, Math.min(17, Number(primarySdg || 1)));
  const sdgList = Array.isArray(sdgNumbers) && sdgNumbers.length > 0 ? sdgNumbers.map(Number) : [primarySdgNum];
  const secDivs = Array.isArray(secondaryDivisions) ? secondaryDivisions.map(Number) : [];
  const targetsList = Array.isArray(sdgTargets) ? sdgTargets.map(String) : [];
  const estBudget = Number(estimatedBudgetPhp ?? budgetPhp ?? 0);
  const code = `PRG-S${String(primarySdgNum).padStart(2, '0')}-${Date.now().toString().slice(-5)}`;
  const activitiesJson = Array.isArray(proposedActivities)
    ? JSON.stringify(proposedActivities.map(String))
    : typeof proposedActivities === 'string' && proposedActivities.trim()
      ? JSON.stringify(proposedActivities.split('\n').map((s: string) => s.trim()).filter(Boolean))
      : '[]';
  const themesJson = Array.isArray(potentialFundingThemes)
    ? JSON.stringify(potentialFundingThemes.map(String))
    : typeof potentialFundingThemes === 'string' && potentialFundingThemes.trim()
      ? JSON.stringify(potentialFundingThemes.split(',').map((s: string) => s.trim()).filter(Boolean))
      : '[]';
  const partnersJson = Array.isArray(partnershipOpportunities)
    ? JSON.stringify(partnershipOpportunities.map(String))
    : typeof partnershipOpportunities === 'string' && partnershipOpportunities.trim()
      ? JSON.stringify(partnershipOpportunities.split('\n').map((s: string) => s.trim()).filter(Boolean))
      : '[]';

  const info = db
    .prepare(`
      INSERT INTO programs (
        program_code, title, division_id, description, objectives, target_beneficiaries,
        coordinator_user_id, coordinator_name, budget_php, funding_source, start_date, end_date,
        status, performance_indicator, created_by,
        executive_summary, geographic_coverage, community_needs, primary_sdg,
        sdg_numbers_json, sdg_targets_json, secondary_divisions_json, potential_partners,
        estimated_budget_php, proposed_funding_sources, implementation_timeline,
        expected_outputs, expected_outcomes, impact_indicators, me_framework,
        sustainability_strategy, risk_assessment, required_approvals,
        funding_eligibility_status, sector_category, is_ai_innovation, ai_category,
        is_template, is_public,
        image_url, program_number, development_problem, proposed_solution,
        proposed_activities, potential_funding_themes, partnership_opportunities,
        project_location, project_duration, indicative_budget_label, project_readiness,
        is_sdg_portfolio, is_additional_initiative
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Approval', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      code,
      String(title).trim(),
      Number(divisionId),
      String(description).trim(),
      String(objectives).trim(),
      String(targetBeneficiaries).trim(),
      req.authUser!.id,
      String(coordinatorName || req.authUser!.fullName).trim(),
      estBudget,
      String(fundingSource || proposedFundingSources || 'General Stewardship').trim(),
      startDate ? String(startDate) : null,
      endDate ? String(endDate) : null,
      String(performanceIndicator || impactIndicators || '').trim() || null,
      req.authUser!.id,
      String(executiveSummary || description).trim(),
      String(geographicCoverage || projectLocation || 'Local Community & Philippine Chapters').trim(),
      String(communityNeeds || developmentProblem || '').trim(),
      primarySdgNum,
      JSON.stringify(sdgList),
      JSON.stringify(targetsList),
      JSON.stringify(secDivs),
      String(potentialPartners || '').trim(),
      estBudget,
      String(proposedFundingSources || fundingSource || 'General Stewardship').trim(),
      String(implementationTimeline || projectDuration || '12 Months').trim(),
      String(expectedOutputs || '').trim(),
      String(expectedOutcomes || '').trim(),
      String(impactIndicators || performanceIndicator || '').trim(),
      String(meFramework || '').trim(),
      String(sustainabilityStrategy || '').trim(),
      String(riskAssessment || '').trim(),
      String(requiredApprovals || 'Division Director, Program Director, Executive Director').trim(),
      String(fundingEligibilityStatus || 'Eligibility Pending Review').trim(),
      String(sectorCategory || 'Community Development').trim(),
      isAiInnovation ? 1 : 0,
      aiCategory ? String(aiCategory).trim() : null,
      String(imageUrl || '').trim(),
      String(programNumber || '').trim(),
      String(developmentProblem || communityNeeds || '').trim(),
      String(proposedSolution || '').trim(),
      activitiesJson,
      themesJson,
      partnersJson,
      String(projectLocation || geographicCoverage || 'Philippine Community Chapters (Site Scoping Pending)').trim(),
      String(projectDuration || implementationTimeline || '12–24 Months (Indicative)').trim(),
      String(indicativeBudgetLabel || 'Pending formal grant scoping (PHP)').trim(),
      String(projectReadiness || 'Concept & Scoping Stage').trim(),
      isSdgPortfolio ? 1 : 0,
      isAdditionalInitiative ? 1 : 0,
    );

  const programId = Number(info.lastInsertRowid);
  db.prepare('INSERT INTO program_objectives (program_id, objective_code, statement, sdg_target_code, status) VALUES (?, ?, ?, ?, ?)').run(
    programId,
    'OBJ-01',
    String(objectives).trim(),
    targetsList[0]?.split(' ')[0] || `${primarySdgNum}.1`,
    'Planned',
  );
  db.prepare(
    'INSERT INTO program_indicators (program_id, indicator_name, unit, baseline_value, planned_target, reported_value, verified_value, verification_status, sdg_number) VALUES (?, ?, ?, 0, ?, 0, 0, ?, ?)',
  ).run(
    programId,
    String(impactIndicators || performanceIndicator || 'Program Beneficiaries Served').trim(),
    'participants',
    100,
    'Pending Verification',
    primarySdgNum,
  );
  if (estBudget > 0) {
    db.prepare(
      'INSERT INTO program_budgets (program_id, line_item, category, planned_php, allocated_php, utilized_php, funding_source, status) VALUES (?, ?, ?, ?, 0, 0, ?, ?)',
    ).run(programId, 'Primary Program Implementation Budget', 'Program Operations', estBudget, String(proposedFundingSources || 'General Stewardship'), 'Planned');
  }

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'PROGRAM_CREATED',
    targetType: 'program',
    targetId: programId,
    approvalStatus: 'Pending Approval',
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: programId, programCode: code });
});

apiRouter.put('/programs/:id', requirePermission('programs.create'), (req: AuthRequest, res) => {
  const programId = Number(req.params.id);
  const existing = toPlain(db.prepare('SELECT id FROM programs WHERE id = ? AND deleted_at IS NULL').get(programId));
  if (!existing) {
    res.status(404).json({ error: 'Program not found.' });
    return;
  }
  const b = req.body as Record<string, any>;
  const primarySdgNum = b.primarySdg ? Math.max(1, Math.min(17, Number(b.primarySdg))) : null;
  const estBudget = b.estimatedBudgetPhp !== undefined ? Number(b.estimatedBudgetPhp) : b.budgetPhp !== undefined ? Number(b.budgetPhp) : null;
  const activitiesJson =
    b.proposedActivities === undefined
      ? null
      : Array.isArray(b.proposedActivities)
        ? JSON.stringify(b.proposedActivities.map(String))
        : JSON.stringify(String(b.proposedActivities).split('\n').map((s) => s.trim()).filter(Boolean));
  const themesJson =
    b.potentialFundingThemes === undefined
      ? null
      : Array.isArray(b.potentialFundingThemes)
        ? JSON.stringify(b.potentialFundingThemes.map(String))
        : JSON.stringify(String(b.potentialFundingThemes).split(',').map((s) => s.trim()).filter(Boolean));
  const partnersJson =
    b.partnershipOpportunities === undefined
      ? null
      : Array.isArray(b.partnershipOpportunities)
        ? JSON.stringify(b.partnershipOpportunities.map(String))
        : JSON.stringify(String(b.partnershipOpportunities).split('\n').map((s) => s.trim()).filter(Boolean));

  db.prepare(`
    UPDATE programs
    SET title = COALESCE(?, title),
        division_id = COALESCE(?, division_id),
        description = COALESCE(?, description),
        objectives = COALESCE(?, objectives),
        target_beneficiaries = COALESCE(?, target_beneficiaries),
        coordinator_name = COALESCE(?, coordinator_name),
        budget_php = COALESCE(?, budget_php),
        funding_source = COALESCE(?, funding_source),
        start_date = COALESCE(?, start_date),
        end_date = COALESCE(?, end_date),
        performance_indicator = COALESCE(?, performance_indicator),
        executive_summary = COALESCE(?, executive_summary),
        geographic_coverage = COALESCE(?, geographic_coverage),
        community_needs = COALESCE(?, community_needs),
        primary_sdg = COALESCE(?, primary_sdg),
        sdg_numbers_json = COALESCE(?, sdg_numbers_json),
        sdg_targets_json = COALESCE(?, sdg_targets_json),
        secondary_divisions_json = COALESCE(?, secondary_divisions_json),
        potential_partners = COALESCE(?, potential_partners),
        estimated_budget_php = COALESCE(?, estimated_budget_php),
        proposed_funding_sources = COALESCE(?, proposed_funding_sources),
        implementation_timeline = COALESCE(?, implementation_timeline),
        expected_outputs = COALESCE(?, expected_outputs),
        expected_outcomes = COALESCE(?, expected_outcomes),
        impact_indicators = COALESCE(?, impact_indicators),
        me_framework = COALESCE(?, me_framework),
        sustainability_strategy = COALESCE(?, sustainability_strategy),
        risk_assessment = COALESCE(?, risk_assessment),
        required_approvals = COALESCE(?, required_approvals),
        funding_eligibility_status = COALESCE(?, funding_eligibility_status),
        sector_category = COALESCE(?, sector_category),
        is_ai_innovation = COALESCE(?, is_ai_innovation),
        ai_category = COALESCE(?, ai_category),
        image_url = COALESCE(?, image_url),
        program_number = COALESCE(?, program_number),
        development_problem = COALESCE(?, development_problem),
        proposed_solution = COALESCE(?, proposed_solution),
        proposed_activities = COALESCE(?, proposed_activities),
        potential_funding_themes = COALESCE(?, potential_funding_themes),
        partnership_opportunities = COALESCE(?, partnership_opportunities),
        project_location = COALESCE(?, project_location),
        project_duration = COALESCE(?, project_duration),
        indicative_budget_label = COALESCE(?, indicative_budget_label),
        project_readiness = COALESCE(?, project_readiness),
        is_sdg_portfolio = COALESCE(?, is_sdg_portfolio),
        is_additional_initiative = COALESCE(?, is_additional_initiative),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    b.title ? String(b.title).trim() : null,
    b.divisionId ? Number(b.divisionId) : null,
    b.description ? String(b.description).trim() : null,
    b.objectives ? String(b.objectives).trim() : null,
    b.targetBeneficiaries ? String(b.targetBeneficiaries).trim() : null,
    b.coordinatorName ? String(b.coordinatorName).trim() : null,
    estBudget,
    b.fundingSource ? String(b.fundingSource).trim() : null,
    b.startDate !== undefined ? b.startDate || null : null,
    b.endDate !== undefined ? b.endDate || null : null,
    b.performanceIndicator ? String(b.performanceIndicator).trim() : null,
    b.executiveSummary !== undefined ? String(b.executiveSummary).trim() : null,
    b.geographicCoverage !== undefined ? String(b.geographicCoverage).trim() : null,
    b.communityNeeds !== undefined ? String(b.communityNeeds).trim() : null,
    primarySdgNum,
    Array.isArray(b.sdgNumbers) ? JSON.stringify(b.sdgNumbers.map(Number)) : null,
    Array.isArray(b.sdgTargets) ? JSON.stringify(b.sdgTargets.map(String)) : null,
    Array.isArray(b.secondaryDivisions) ? JSON.stringify(b.secondaryDivisions.map(Number)) : null,
    b.potentialPartners !== undefined ? String(b.potentialPartners).trim() : null,
    estBudget,
    b.proposedFundingSources !== undefined ? String(b.proposedFundingSources).trim() : null,
    b.implementationTimeline !== undefined ? String(b.implementationTimeline).trim() : null,
    b.expectedOutputs !== undefined ? String(b.expectedOutputs).trim() : null,
    b.expectedOutcomes !== undefined ? String(b.expectedOutcomes).trim() : null,
    b.impactIndicators !== undefined ? String(b.impactIndicators).trim() : null,
    b.meFramework !== undefined ? String(b.meFramework).trim() : null,
    b.sustainabilityStrategy !== undefined ? String(b.sustainabilityStrategy).trim() : null,
    b.riskAssessment !== undefined ? String(b.riskAssessment).trim() : null,
    b.requiredApprovals !== undefined ? String(b.requiredApprovals).trim() : null,
    b.fundingEligibilityStatus !== undefined ? String(b.fundingEligibilityStatus).trim() : null,
    b.sectorCategory !== undefined ? String(b.sectorCategory).trim() : null,
    b.isAiInnovation !== undefined ? (b.isAiInnovation ? 1 : 0) : null,
    b.aiCategory !== undefined ? (b.aiCategory ? String(b.aiCategory).trim() : null) : null,
    b.imageUrl !== undefined ? String(b.imageUrl).trim() : null,
    b.programNumber !== undefined ? String(b.programNumber).trim() : null,
    b.developmentProblem !== undefined ? String(b.developmentProblem).trim() : null,
    b.proposedSolution !== undefined ? String(b.proposedSolution).trim() : null,
    activitiesJson,
    themesJson,
    partnersJson,
    b.projectLocation !== undefined ? String(b.projectLocation).trim() : null,
    b.projectDuration !== undefined ? String(b.projectDuration).trim() : null,
    b.indicativeBudgetLabel !== undefined ? String(b.indicativeBudgetLabel).trim() : null,
    b.projectReadiness !== undefined ? String(b.projectReadiness).trim() : null,
    b.isSdgPortfolio !== undefined ? (b.isSdgPortfolio ? 1 : 0) : null,
    b.isAdditionalInitiative !== undefined ? (b.isAdditionalInitiative ? 1 : 0) : null,
    programId,
  );

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'PROGRAM_UPDATED',
    targetType: 'program',
    targetId: programId,
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.post('/programs/:id/image', requirePermission('programs.create'), (req: AuthRequest, res) => {
  const programId = Number(req.params.id);
  const existing = toPlain(db.prepare('SELECT id, program_code FROM programs WHERE id = ? AND deleted_at IS NULL').get(programId)) as
    | { id: number; program_code: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Program not found.' });
    return;
  }
  const { filename, mimeType, base64Content } = req.body as {
    filename?: string;
    mimeType?: string;
    base64Content?: string;
  };
  const allowedMimes: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const ext = mimeType ? allowedMimes[mimeType.toLowerCase()] : undefined;
  if (!filename || !ext || !base64Content) {
    res.status(400).json({ error: 'Valid PNG, JPG, or WebP image file and base64 payload are required.' });
    return;
  }
  const cleanB64 = base64Content.includes(',') ? base64Content.split(',')[1] : base64Content;
  const buffer = Buffer.from(cleanB64, 'base64');
  if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be non-empty and under 5 MB.' });
    return;
  }

  const imgDir = path.resolve(process.cwd(), 'data', 'program-images');
  if (!fs.existsSync(imgDir)) {
    fs.mkdirSync(imgDir, { recursive: true });
  }
  const storedName = `prog_${programId}_${Date.now()}${ext}`;
  fs.writeFileSync(path.join(imgDir, storedName), buffer);
  const imageUrl = `/api/public/program-images/${storedName}`;
  db.prepare("UPDATE programs SET image_url = ?, updated_at = datetime('now') WHERE id = ?").run(imageUrl, programId);

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'PROGRAM_IMAGE_UPLOADED',
    targetType: 'program',
    targetId: programId,
    evidence: { imageUrl, bytes: buffer.length },
    ipAddress: req.ip,
  });
  res.json({ ok: true, imageUrl });
});

apiRouter.post('/programs/:id/duplicate', requirePermission('programs.create'), (req: AuthRequest, res) => {
  const sourceId = Number(req.params.id);
  const src = toPlain(db.prepare('SELECT * FROM programs WHERE id = ? AND deleted_at IS NULL').get(sourceId)) as Record<string, any> | undefined;
  if (!src) {
    res.status(404).json({ error: 'Source program/template not found.' });
    return;
  }
  const newCode = `PRG-S${String(src.primary_sdg || 1).padStart(2, '0')}-${Date.now().toString().slice(-5)}`;
  const info = db
    .prepare(`
      INSERT INTO programs (
        program_code, title, division_id, description, objectives, target_beneficiaries,
        coordinator_user_id, coordinator_name, budget_php, funding_source, start_date, end_date,
        status, performance_indicator, created_by,
        executive_summary, geographic_coverage, community_needs, primary_sdg,
        sdg_numbers_json, sdg_targets_json, secondary_divisions_json, potential_partners,
        estimated_budget_php, proposed_funding_sources, implementation_timeline,
        expected_outputs, expected_outcomes, impact_indicators, me_framework,
        sustainability_strategy, risk_assessment, required_approvals,
        funding_eligibility_status, sector_category, is_ai_innovation, ai_category,
        is_template, is_public
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Draft', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0)
    `)
    .run(
      newCode,
      `${src.title} (Working Copy)`,
      src.division_id,
      src.description,
      src.objectives,
      src.target_beneficiaries,
      req.authUser!.id,
      req.authUser!.fullName,
      src.budget_php,
      src.funding_source,
      src.start_date,
      src.end_date,
      src.performance_indicator,
      req.authUser!.id,
      src.executive_summary,
      src.geographic_coverage,
      src.community_needs,
      src.primary_sdg,
      src.sdg_numbers_json,
      src.sdg_targets_json,
      src.secondary_divisions_json,
      src.potential_partners,
      src.estimated_budget_php,
      src.proposed_funding_sources,
      src.implementation_timeline,
      src.expected_outputs,
      src.expected_outcomes,
      src.impact_indicators,
      src.me_framework,
      src.sustainability_strategy,
      src.risk_assessment,
      src.required_approvals,
      'Eligibility Pending Review',
      src.sector_category,
      src.is_ai_innovation,
      src.ai_category,
    );

  const newId = Number(info.lastInsertRowid);
  const objs = toPlainList(db.prepare('SELECT * FROM program_objectives WHERE program_id = ?').all(sourceId));
  for (const o of objs as any[]) {
    db.prepare('INSERT INTO program_objectives (program_id, objective_code, statement, sdg_target_code, status) VALUES (?, ?, ?, ?, ?)').run(
      newId,
      o.objective_code,
      o.statement,
      o.sdg_target_code,
      'Planned',
    );
  }
  const inds = toPlainList(db.prepare('SELECT * FROM program_indicators WHERE program_id = ?').all(sourceId));
  for (const i of inds as any[]) {
    db.prepare(
      'INSERT INTO program_indicators (program_id, indicator_name, unit, baseline_value, planned_target, reported_value, verified_value, verification_status, sdg_number) VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?)',
    ).run(newId, i.indicator_name, i.unit, i.baseline_value, i.planned_target, 'Pending Verification', i.sdg_number);
  }
  const buds = toPlainList(db.prepare('SELECT * FROM program_budgets WHERE program_id = ?').all(sourceId));
  for (const b of buds as any[]) {
    db.prepare(
      'INSERT INTO program_budgets (program_id, line_item, category, planned_php, allocated_php, utilized_php, funding_source, status) VALUES (?, ?, ?, ?, 0, 0, ?, ?)',
    ).run(newId, b.line_item, b.category, b.planned_php, b.funding_source, 'Planned');
  }

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'PROGRAM_DUPLICATED',
    targetType: 'program',
    targetId: newId,
    evidence: { sourceProgramId: sourceId, newCode },
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: newId, programCode: newCode });
});

apiRouter.patch('/programs/:id/status', requirePermission('programs.approve'), (req: AuthRequest, res) => {
  const { status, impactSummary, isPublic } = req.body as { status?: string; impactSummary?: string; isPublic?: boolean };
  const allowedStatuses = [
    'Template (Pending Review)',
    'Draft',
    'Pending Approval',
    'Approved',
    'Active',
    'On Hold',
    'Completed',
    'Archived',
    'Proposed / Open for Partnership',
    'Proposed / Active Scoping',
    'Proposed Institutional Initiative',
    'Pilot Governance Framework Active',
    'Exploratory / Partnership Seeking',
    'Operational Core Capability',
    'Active Onboarding Infrastructure',
  ];
  if (!status || !allowedStatuses.includes(status)) {
    res.status(400).json({ error: 'Invalid program status.' });
    return;
  }
  const programId = Number(req.params.id);
  const existingRow = toPlain(db.prepare('SELECT is_sdg_portfolio FROM programs WHERE id = ?').get(programId)) as
    | { is_sdg_portfolio?: number }
    | undefined;
  const isPortfolio = Boolean(existingRow?.is_sdg_portfolio);
  const publishFlag =
    status === 'Archived' || status === 'Draft' || status === 'Pending Approval' || status === 'Template (Pending Review)'
      ? 0
      : isPublic !== undefined
        ? isPublic
          ? 1
          : 0
        : ['Approved', 'Active', 'Completed'].includes(status) || isPortfolio
          ? 1
          : 0;
  const templateFlag = status === 'Template (Pending Review)' ? 1 : 0;

  db.prepare(`
    UPDATE programs
    SET status = ?,
        is_public = ?,
        is_template = CASE WHEN ? = 0 THEN 0 ELSE is_template END,
        impact_summary = COALESCE(?, impact_summary),
        approved_by = CASE WHEN ? IN ('Approved', 'Active') THEN ? ELSE approved_by END,
        approved_at = CASE WHEN ? IN ('Approved', 'Active') THEN datetime('now') ELSE approved_at END,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(status, publishFlag, templateFlag, impactSummary || null, status, req.authUser!.id, status, programId);

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'PROGRAM_STATUS_UPDATED',
    targetType: 'program',
    targetId: programId,
    approvalStatus: status,
    evidence: { isPublic: Boolean(publishFlag) },
    ipAddress: req.ip,
  });
  res.json({ ok: true, isPublic: Boolean(publishFlag) });
});

apiRouter.get('/programs/:id/milestones', requireAuth, (req, res) => {
  const rows = toPlainList(
    db.prepare('SELECT * FROM program_milestones WHERE program_id = ? ORDER BY due_date ASC').all(Number(req.params.id)),
  );
  res.json({ milestones: rows });
});

apiRouter.post('/programs/:id/milestones', requirePermission('programs.create'), (req, res) => {
  const { title, dueDate, status, notes } = req.body as Record<string, string | undefined>;
  if (!title) {
    res.status(400).json({ error: 'Milestone title is required.' });
    return;
  }
  const info = db
    .prepare('INSERT INTO program_milestones (program_id, title, due_date, status, notes) VALUES (?, ?, ?, ?, ?)')
    .run(Number(req.params.id), title.trim(), dueDate || null, status || 'Pending', notes || null);
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.patch('/programs/milestones/:milestoneId', requirePermission('programs.create'), (req, res) => {
  const { status, notes } = req.body as { status?: string; notes?: string };
  db.prepare('UPDATE program_milestones SET status = COALESCE(?, status), notes = COALESCE(?, notes) WHERE id = ?').run(
    status || null,
    notes || null,
    Number(req.params.milestoneId),
  );
  res.json({ ok: true });
});

// Project Tasks (Kanban & Timeline)
apiRouter.post('/programs/:id/tasks', requirePermission('programs.create'), (req: AuthRequest, res) => {
  const { title, description, boardColumn, priority, assigneeName, startDate, dueDate, progressPercent } = req.body as Record<string, any>;
  if (!title) {
    res.status(400).json({ error: 'Task title is required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO program_tasks (
        program_id, title, description, board_column, priority, assignee_name,
        start_date, due_date, progress_percent, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      Number(req.params.id),
      String(title).trim(),
      description ? String(description).trim() : null,
      String(boardColumn || 'Backlog'),
      String(priority || 'Medium'),
      assigneeName ? String(assigneeName).trim() : req.authUser!.fullName,
      startDate || null,
      dueDate || null,
      Number(progressPercent || 0),
      req.authUser!.id,
    );
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.patch('/programs/tasks/:taskId', requirePermission('programs.create'), (req, res) => {
  const { boardColumn, priority, assigneeName, startDate, dueDate, progressPercent, title } = req.body as Record<string, any>;
  db.prepare(`
    UPDATE program_tasks
    SET title = COALESCE(?, title),
        board_column = COALESCE(?, board_column),
        priority = COALESCE(?, priority),
        assignee_name = COALESCE(?, assignee_name),
        start_date = COALESCE(?, start_date),
        due_date = COALESCE(?, due_date),
        progress_percent = COALESCE(?, progress_percent),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title || null,
    boardColumn || null,
    priority || null,
    assigneeName || null,
    startDate || null,
    dueDate || null,
    progressPercent !== undefined ? Number(progressPercent) : null,
    Number(req.params.taskId),
  );
  res.json({ ok: true });
});

apiRouter.delete('/programs/tasks/:taskId', requirePermission('programs.create'), (req, res) => {
  db.prepare('DELETE FROM program_tasks WHERE id = ?').run(Number(req.params.taskId));
  res.json({ ok: true });
});

// Program Budget Lines
apiRouter.post('/programs/:id/budgets', requirePermission('programs.create'), (req, res) => {
  const { lineItem, category, plannedPhp, allocatedPhp, utilizedPhp, fundingSource, status } = req.body as Record<string, any>;
  if (!lineItem) {
    res.status(400).json({ error: 'Budget line item is required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO program_budgets (program_id, line_item, category, planned_php, allocated_php, utilized_php, funding_source, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      Number(req.params.id),
      String(lineItem).trim(),
      String(category || 'Operations'),
      Number(plannedPhp || 0),
      Number(allocatedPhp || 0),
      Number(utilizedPhp || 0),
      fundingSource ? String(fundingSource).trim() : null,
      String(status || 'Planned'),
    );
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.patch('/programs/budgets/:budgetId', requirePermission('programs.create'), (req: AuthRequest, res) => {
  const { allocatedPhp, utilizedPhp, status } = req.body as { allocatedPhp?: number; utilizedPhp?: number; status?: string };
  if (
    (allocatedPhp !== undefined || status === 'Approved') &&
    !req.authUser!.roles.includes('super_administrator') &&
    !req.authUser!.roles.includes('finance_officer') &&
    !req.authUser!.roles.includes('executive_director') &&
    !req.authUser!.permissions.includes('finance.verify')
  ) {
    res.status(403).json({ error: 'Only Finance Officer, Executive Director, or Super Admin can approve budget allocations.' });
    return;
  }
  db.prepare(`
    UPDATE program_budgets
    SET allocated_php = COALESCE(?, allocated_php),
        utilized_php = COALESCE(?, utilized_php),
        status = COALESCE(?, status),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    allocatedPhp !== undefined ? Number(allocatedPhp) : null,
    utilizedPhp !== undefined ? Number(utilizedPhp) : null,
    status || null,
    Number(req.params.budgetId),
  );
  res.json({ ok: true });
});

// Program Impact Indicators (Planned / Reported / Verified separation)
apiRouter.post('/programs/:id/indicators', requirePermission('programs.create'), (req, res) => {
  const { indicatorName, unit, baselineValue, plannedTarget, sdgNumber } = req.body as Record<string, any>;
  if (!indicatorName) {
    res.status(400).json({ error: 'Indicator name is required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO program_indicators (program_id, indicator_name, unit, baseline_value, planned_target, sdg_number)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(Number(req.params.id), String(indicatorName).trim(), String(unit || 'count'), Number(baselineValue || 0), Number(plannedTarget || 0), sdgNumber ? Number(sdgNumber) : null);
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.patch('/programs/indicators/:indId', requirePermission('programs.create'), (req: AuthRequest, res) => {
  const { reportedValue, verifiedValue, verificationStatus, plannedTarget } = req.body as Record<string, any>;
  if (
    (verifiedValue !== undefined || verificationStatus === 'Verified') &&
    !req.authUser!.roles.includes('super_administrator') &&
    !req.authUser!.roles.includes('executive_director') &&
    !req.authUser!.roles.includes('program_director') &&
    !req.authUser!.roles.includes('compliance_officer') &&
    !req.authUser!.permissions.includes('programs.approve')
  ) {
    res.status(403).json({ error: 'Only Program Director, Executive Director, Compliance Officer, or Super Admin can mark impact figures Verified.' });
    return;
  }
  db.prepare(`
    UPDATE program_indicators
    SET planned_target = COALESCE(?, planned_target),
        reported_value = COALESCE(?, reported_value),
        verified_value = COALESCE(?, verified_value),
        verification_status = COALESCE(?, verification_status),
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    plannedTarget !== undefined ? Number(plannedTarget) : null,
    reportedValue !== undefined ? Number(reportedValue) : null,
    verifiedValue !== undefined ? Number(verifiedValue) : null,
    verificationStatus || null,
    Number(req.params.indId),
  );
  res.json({ ok: true });
});

apiRouter.post('/programs/:id/register', requireAuth, (req: AuthRequest, res) => {
  const programId = Number(req.params.id);
  const program = toPlain(db.prepare('SELECT id, title, status FROM programs WHERE id = ? AND deleted_at IS NULL').get(programId)) as
    | { id: number; title: string; status: string }
    | undefined;
  if (!program || !['Active', 'Approved'].includes(program.status)) {
    res.status(400).json({ error: 'Program is not currently open for registration.' });
    return;
  }
  db.prepare(`
    INSERT INTO program_participants (program_id, user_id, participant_name, participant_email)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(program_id, participant_email) DO NOTHING
  `).run(programId, req.authUser!.id, req.authUser!.fullName, req.authUser!.email);

  createNotification(req.authUser!.id, 'Program Registration Confirmed', `You are registered for "${program.title}".`);
  res.status(201).json({ ok: true });
});

// ============================================================
// EVENTS & VOLUNTEER MANAGEMENT (SECTION 15)
// ============================================================
apiRouter.post('/events', requirePermission('events.manage'), (req: AuthRequest, res) => {
  const { title, divisionId, programId, eventDate, startTime, location, description, capacity } = req.body as Record<
    string,
    string | number | undefined
  >;
  if (!title || !divisionId || !eventDate || !startTime || !location || !description) {
    res.status(400).json({ error: 'All event fields are required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO events (title, division_id, program_id, event_date, start_time, location, description, capacity, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      String(title).trim(),
      Number(divisionId),
      programId ? Number(programId) : null,
      String(eventDate),
      String(startTime),
      String(location).trim(),
      String(description).trim(),
      Number(capacity || 100),
      req.authUser!.id,
    );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'EVENT_CREATED',
    targetType: 'event',
    targetId: Number(info.lastInsertRowid),
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.post('/events/:id/register', (req: AuthRequest, res) => {
  const eventId = Number(req.params.id);
  const { attendeeName, attendeeEmail } = req.body as { attendeeName?: string; attendeeEmail?: string };
  const name = attendeeName?.trim() || req.authUser?.fullName;
  const email = attendeeEmail?.trim().toLowerCase() || req.authUser?.email;

  if (!name || !email) {
    res.status(400).json({ error: 'Name and email are required to register for an event.' });
    return;
  }

  const eventRow = toPlain(db.prepare('SELECT id, title, capacity FROM events WHERE id = ?').get(eventId)) as
    | { id: number; title: string; capacity: number }
    | undefined;
  if (!eventRow) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }

  db.prepare(`
    INSERT INTO event_registrations (event_id, user_id, attendee_name, attendee_email)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(event_id, attendee_email) DO NOTHING
  `).run(eventId, req.authUser?.id ?? null, name, email);

  if (req.authUser) {
    createNotification(req.authUser.id, 'Event Registration Confirmed', `Confirmed for event: ${eventRow.title}`);
  }
  res.status(201).json({ ok: true });
});

apiRouter.get('/volunteers', requirePermission('volunteers.manage'), (_req, res) => {
  const volunteers = toPlainList(
    db
      .prepare(`
        SELECT v.*, pd.name AS division_name,
               COALESCE((SELECT SUM(vh.hours) FROM volunteer_hours vh WHERE vh.volunteer_id = v.id), 0) AS logged_hours
        FROM volunteers v
        LEFT JOIN program_divisions pd ON pd.id = v.preferred_division_id
        ORDER BY v.created_at DESC
      `)
      .all(),
  );
  const assignments = toPlainList(
    db
      .prepare(`
        SELECT va.*, v.full_name AS volunteer_name, e.title AS event_title, p.title AS program_title
        FROM volunteer_assignments va
        JOIN volunteers v ON v.id = va.volunteer_id
        LEFT JOIN events e ON e.id = va.event_id
        LEFT JOIN programs p ON p.id = va.program_id
        ORDER BY va.created_at DESC
      `)
      .all(),
  );
  const hours = toPlainList(
    db
      .prepare(`
        SELECT vh.*, v.full_name AS volunteer_name
        FROM volunteer_hours vh
        JOIN volunteers v ON v.id = vh.volunteer_id
        ORDER BY vh.activity_date DESC
      `)
      .all(),
  );
  res.json({ volunteers, assignments, hours });
});

apiRouter.post('/volunteers/assign', requirePermission('volunteers.manage'), (req: AuthRequest, res) => {
  const { volunteerId, eventId, programId, roleTitle } = req.body as Record<string, string | number | undefined>;
  if (!volunteerId || !roleTitle) {
    res.status(400).json({ error: 'Volunteer and role title are required.' });
    return;
  }
  const info = db
    .prepare('INSERT INTO volunteer_assignments (volunteer_id, event_id, program_id, role_title, assigned_by) VALUES (?, ?, ?, ?, ?)')
    .run(Number(volunteerId), eventId ? Number(eventId) : null, programId ? Number(programId) : null, String(roleTitle).trim(), req.authUser!.id);
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.post('/volunteers/hours', requireAuth, (req: AuthRequest, res) => {
  const { volunteerId, programId, activityDate, hours, notes } = req.body as Record<string, string | number | undefined>;
  let targetVolunteerId = volunteerId ? Number(volunteerId) : null;
  if (!targetVolunteerId) {
    const ownVol = toPlain(db.prepare('SELECT id FROM volunteers WHERE user_id = ? OR email = ?').get(req.authUser!.id, req.authUser!.email)) as
      | { id: number }
      | undefined;
    targetVolunteerId = ownVol?.id ?? null;
  }
  if (!targetVolunteerId || !activityDate || !hours || Number(hours) <= 0) {
    res.status(400).json({ error: 'Valid volunteer record, date, and positive hours are required.' });
    return;
  }
  const info = db
    .prepare('INSERT INTO volunteer_hours (volunteer_id, program_id, activity_date, hours, notes) VALUES (?, ?, ?, ?, ?)')
    .run(targetVolunteerId, programId ? Number(programId) : null, String(activityDate), Number(hours), notes ? String(notes).trim() : null);
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.post('/volunteers/hours/:id/verify', requirePermission('volunteers.manage'), (req: AuthRequest, res) => {
  db.prepare("UPDATE volunteer_hours SET verified_by = ?, verified_at = datetime('now') WHERE id = ?").run(
    req.authUser!.id,
    Number(req.params.id),
  );
  res.json({ ok: true });
});

// ============================================================
// DIVISION 3: EDUCATION & TRAINING + CERTIFICATES
// ============================================================
apiRouter.post('/courses', requirePermission('education.manage'), (req: AuthRequest, res) => {
  const { title, category, instructorName, schedule, description } = req.body as Record<string, string | undefined>;
  if (!title || !category || !instructorName || !schedule || !description) {
    res.status(400).json({ error: 'All course fields are required.' });
    return;
  }
  const courseCode = `CRS-${Date.now().toString().slice(-5)}`;
  const info = db
    .prepare('INSERT INTO courses (course_code, title, category, instructor_name, schedule, description, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(courseCode, title.trim(), category.trim(), instructorName.trim(), schedule.trim(), description.trim(), req.authUser!.id);
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid), courseCode });
});

apiRouter.post('/courses/:id/enroll', requireAuth, (req: AuthRequest, res) => {
  const courseId = Number(req.params.id);
  const { scholarshipRequested } = req.body as { scholarshipRequested?: boolean };
  const course = toPlain(db.prepare('SELECT id, title FROM courses WHERE id = ?').get(courseId)) as
    | { id: number; title: string }
    | undefined;
  if (!course) {
    res.status(404).json({ error: 'Course not found.' });
    return;
  }
  db.prepare(`
    INSERT INTO course_enrollments (
      course_id, user_id, student_name, student_email, scholarship_requested, scholarship_status
    ) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(course_id, student_email) DO NOTHING
  `).run(
    courseId,
    req.authUser!.id,
    req.authUser!.fullName,
    req.authUser!.email,
    scholarshipRequested ? 1 : 0,
    scholarshipRequested ? 'Pending Review' : 'None',
  );
  createNotification(req.authUser!.id, 'Course Enrollment Confirmed', `Enrolled in "${course.title}".`);
  res.status(201).json({ ok: true });
});

apiRouter.get('/education/enrollments', requirePermission('education.manage'), (_req, res) => {
  const enrollments = toPlainList(
    db
      .prepare(`
        SELECT ce.*, c.title AS course_title, c.course_code
        FROM course_enrollments ce
        JOIN courses c ON c.id = ce.course_id
        ORDER BY ce.enrolled_at DESC
      `)
      .all(),
  );
  const certificates = toPlainList(
    db.prepare('SELECT * FROM certificates ORDER BY issued_at DESC').all(),
  );
  res.json({ enrollments, certificates });
});

apiRouter.post('/certificates', requirePermission('education.certificates.issue'), (req: AuthRequest, res) => {
  const { courseId, recipientName, recipientEmail, title } = req.body as {
    courseId?: number;
    recipientName?: string;
    recipientEmail?: string;
    title?: string;
  };
  if (!recipientName || !recipientEmail || !title) {
    res.status(400).json({ error: 'Recipient name, email, and certificate title are required.' });
    return;
  }
  const userRow = db.prepare('SELECT id FROM users WHERE email = ?').get(recipientEmail.trim().toLowerCase()) as
    | { id: number }
    | undefined;
  const certCode = `GOTHG-CERT-${Date.now().toString().slice(-6)}`;
  const info = db
    .prepare(`
      INSERT INTO certificates (certificate_code, course_id, user_id, recipient_name, recipient_email, title, issued_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `)
    .run(certCode, courseId || null, userRow?.id ?? null, recipientName.trim(), recipientEmail.trim().toLowerCase(), title.trim(), req.authUser!.id);

  if (userRow) {
    createNotification(userRow.id, 'Training Certificate Issued', `Official certificate issued: ${title.trim()} (${certCode})`);
  }
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'CERTIFICATE_ISSUED',
    targetType: 'certificate',
    targetId: certCode,
    approvalStatus: 'Authorized',
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid), certificateCode: certCode });
});

// ============================================================
// DIVISION 2 & 4: OUTREACH, BENEFICIARIES & SOCIAL WELLNESS
// ============================================================
apiRouter.post('/assistance-requests', (req: AuthRequest, res) => {
  const { divisionId, requesterName, requesterEmail, requestType, details, consent } = req.body as {
    divisionId?: number;
    requesterName?: string;
    requesterEmail?: string;
    requestType?: string;
    details?: string;
    consent?: boolean;
  };
  if (!requesterName || !requesterEmail || !requestType || !details || !consent) {
    res.status(400).json({ error: 'All fields and RA 10173 privacy consent are required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO community_assistance_requests (
        user_id, division_id, requester_name, requester_email, request_type, details, is_confidential
      ) VALUES (?, ?, ?, ?, ?, ?, 1)
    `)
    .run(
      req.authUser?.id ?? null,
      divisionId === 4 ? 4 : 2,
      requesterName.trim(),
      requesterEmail.trim().toLowerCase(),
      requestType.trim(),
      details.trim(),
    );
  logAuditEvent({
    actorUserId: req.authUser?.id ?? null,
    actorEmail: requesterEmail.trim().toLowerCase(),
    action: 'ASSISTANCE_REQUEST_SUBMITTED',
    targetType: 'assistance_request',
    targetId: Number(info.lastInsertRowid),
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.get('/assistance-requests', requirePermission('outreach.beneficiaries.manage'), (req: AuthRequest, res) => {
  const rows = toPlainList(
    db.prepare('SELECT * FROM community_assistance_requests ORDER BY created_at DESC').all(),
  );
  const beneficiaries = toPlainList(db.prepare('SELECT * FROM beneficiaries ORDER BY created_at DESC').all());
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'BENEFICIARY_RECORDS_VIEWED',
    targetType: 'beneficiaries',
    ipAddress: req.ip,
  });
  res.json({ assistanceRequests: rows, beneficiaries });
});

apiRouter.patch('/assistance-requests/:id', requirePermission('outreach.beneficiaries.manage'), (req: AuthRequest, res) => {
  const { status, resolutionNotes } = req.body as { status?: string; resolutionNotes?: string };
  db.prepare(`
    UPDATE community_assistance_requests
    SET status = COALESCE(?, status),
        resolution_notes = COALESCE(?, resolution_notes),
        reviewed_by = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(status || null, resolutionNotes || null, req.authUser!.id, Number(req.params.id));
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'ASSISTANCE_REQUEST_REVIEWED',
    targetType: 'assistance_request',
    targetId: Number(req.params.id),
    approvalStatus: status || 'Updated',
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.post('/beneficiaries', requirePermission('outreach.beneficiaries.manage'), (req: AuthRequest, res) => {
  const { fullName, contactInfo, householdSize, needsCategory } = req.body as Record<string, string | number | undefined>;
  if (!fullName || !needsCategory) {
    res.status(400).json({ error: 'Beneficiary full name and needs category are required.' });
    return;
  }
  const code = `BEN-${Date.now().toString().slice(-6)}`;
  const info = db
    .prepare(`
      INSERT INTO beneficiaries (beneficiary_code, full_name, contact_info, household_size, needs_category, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(code, String(fullName).trim(), contactInfo ? String(contactInfo).trim() : null, Number(householdSize || 1), String(needsCategory).trim(), req.authUser!.id);
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid), beneficiaryCode: code });
});

// ============================================================
// DIVISION 5: MEDIA & ANNOUNCEMENTS (HUMAN APPROVAL GATE)
// ============================================================
apiRouter.get('/media/manage', requirePermission('admin.portal.view'), (_req, res) => {
  const announcements = toPlainList(db.prepare('SELECT * FROM announcements ORDER BY created_at DESC').all());
  const mediaAssets = toPlainList(db.prepare('SELECT * FROM media_assets ORDER BY created_at DESC').all());
  res.json({ announcements, mediaAssets });
});

apiRouter.post('/announcements', requirePermission('admin.portal.view'), (req: AuthRequest, res) => {
  const { title, body, divisionId, isPublic } = req.body as {
    title?: string;
    body?: string;
    divisionId?: number;
    isPublic?: boolean;
  };
  if (!title || !body) {
    res.status(400).json({ error: 'Announcement title and body are required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO announcements (title, body, division_id, is_public, status, created_by)
      VALUES (?, ?, ?, ?, 'Pending Approval', ?)
    `)
    .run(title.trim(), body.trim(), divisionId || 5, isPublic === false ? 0 : 1, req.authUser!.id);

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'ANNOUNCEMENT_DRAFTED',
    targetType: 'announcement',
    targetId: Number(info.lastInsertRowid),
    approvalStatus: 'Pending Approval',
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid), status: 'Pending Approval' });
});

apiRouter.post('/announcements/:id/approve', requirePermission('media.publish.approve'), (req: AuthRequest, res) => {
  const { decision } = req.body as { decision?: 'Published' | 'Rejected' };
  const newStatus = decision === 'Rejected' ? 'Rejected' : 'Published';
  db.prepare(`
    UPDATE announcements
    SET status = ?,
        approved_by = ?,
        published_at = CASE WHEN ? = 'Published' THEN datetime('now') ELSE published_at END
    WHERE id = ?
  `).run(newStatus, req.authUser!.id, newStatus, Number(req.params.id));

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'ANNOUNCEMENT_PUBLICATION_DECISION',
    targetType: 'announcement',
    targetId: Number(req.params.id),
    approvalStatus: newStatus,
    ipAddress: req.ip,
  });
  res.json({ ok: true, status: newStatus });
});

apiRouter.post('/media', requirePermission('admin.portal.view'), (req: AuthRequest, res) => {
  const { title, assetType, summary, divisionId } = req.body as Record<string, string | number | undefined>;
  if (!title || !assetType || !summary) {
    res.status(400).json({ error: 'Title, asset type, and summary are required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO media_assets (title, asset_type, summary, division_id, status, created_by)
      VALUES (?, ?, ?, ?, 'Pending Approval', ?)
    `)
    .run(String(title).trim(), String(assetType).trim(), String(summary).trim(), Number(divisionId || 5), req.authUser!.id);
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid), status: 'Pending Approval' });
});

apiRouter.post('/media/:id/approve', requirePermission('media.publish.approve'), (req: AuthRequest, res) => {
  const { decision } = req.body as { decision?: 'Published' | 'Rejected' };
  const newStatus = decision === 'Rejected' ? 'Rejected' : 'Published';
  db.prepare(`
    UPDATE media_assets
    SET status = ?,
        approved_by = ?,
        published_at = CASE WHEN ? = 'Published' THEN datetime('now') ELSE published_at END
    WHERE id = ?
  `).run(newStatus, req.authUser!.id, newStatus, Number(req.params.id));
  res.json({ ok: true, status: newStatus });
});

// ============================================================
// DONATIONS & FINANCIAL ADMINISTRATION (SECTION 16)
// ============================================================
apiRouter.post('/donations', (req: AuthRequest, res) => {
  const { donorName, donorEmail, amountPhp, category, paymentMethod, referenceCode, campaignId, isRestricted, notes } =
    req.body as {
      donorName?: string;
      donorEmail?: string;
      amountPhp?: number;
      category?: string;
      paymentMethod?: string;
      referenceCode?: string;
      campaignId?: number;
      isRestricted?: boolean;
      notes?: string;
    };

  if (!donorName || !donorEmail || !amountPhp || Number(amountPhp) <= 0 || !referenceCode) {
    res.status(400).json({ error: 'Donor name, email, positive PHP amount, and transfer/pledge reference code are required.' });
    return;
  }

  const normalizedEmail = donorEmail.trim().toLowerCase();
  db.prepare('INSERT OR IGNORE INTO donors (user_id, full_name, email) VALUES (?, ?, ?)').run(
    req.authUser?.id ?? null,
    donorName.trim(),
    normalizedEmail,
  );
  const donorRow = db.prepare('SELECT id FROM donors WHERE email = ?').get(normalizedEmail) as { id: number };

  const info = db
    .prepare(`
      INSERT INTO donations (
        donor_id, user_id, campaign_id, donor_name, donor_email, amount_php,
        category, payment_method, reference_code, is_restricted, status, recorded_by, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending Verification', ?, ?)
    `)
    .run(
      donorRow.id,
      req.authUser?.id ?? null,
      campaignId || null,
      donorName.trim(),
      normalizedEmail,
      Number(amountPhp),
      category?.trim() || 'General Tithe & Offering',
      paymentMethod?.trim() || 'Bank Transfer Reference',
      referenceCode.trim(),
      isRestricted ? 1 : 0,
      req.authUser?.id ?? null,
      notes?.trim() || null,
    );

  logAuditEvent({
    actorUserId: req.authUser?.id ?? null,
    actorEmail: req.authUser?.email || normalizedEmail,
    action: 'DONATION_RECORDED_PENDING_VERIFICATION',
    targetType: 'donation',
    targetId: Number(info.lastInsertRowid),
    approvalStatus: 'Pending Verification',
    evidence: { amountPhp: Number(amountPhp), paymentMethod: paymentMethod || 'Bank Transfer Reference' },
    ipAddress: req.ip,
  });

  res.status(201).json({
    ok: true,
    id: Number(info.lastInsertRowid),
    status: 'Pending Verification',
    message: 'Donation reference recorded. Receipt will be issued once verified by a Finance Officer.',
  });
});

apiRouter.get('/finance/ledger', requirePermission('finance.record'), (_req, res) => {
  const donations = toPlainList(db.prepare('SELECT * FROM donations ORDER BY created_at DESC').all());
  const campaigns = toPlainList(db.prepare('SELECT * FROM donation_campaigns ORDER BY created_at DESC').all());
  const financialRecords = toPlainList(db.prepare('SELECT * FROM financial_records ORDER BY created_at DESC').all());
  const totals = toPlain(
    db
      .prepare(`
        SELECT
          COALESCE((SELECT SUM(amount_php) FROM donations WHERE status = 'Verified'), 0) AS verifiedDonationsPhp,
          COALESCE((SELECT SUM(amount_php) FROM donations WHERE status = 'Pending Verification'), 0) AS pendingDonationsPhp,
          COALESCE((SELECT SUM(amount_php) FROM donations WHERE status = 'Verified' AND is_restricted = 1), 0) AS restrictedDonationsPhp,
          COALESCE((SELECT SUM(amount_php) FROM financial_records WHERE status = 'Approved' AND record_type = 'Allocation'), 0) AS approvedAllocationsPhp
      `)
      .get(),
  );
  res.json({ donations, campaigns, financialRecords, totals });
});

apiRouter.post('/campaigns', requirePermission('finance.record'), (req: AuthRequest, res) => {
  const { title, divisionId, category, goalAmountPhp, isRestricted, description } = req.body as Record<
    string,
    string | number | boolean | undefined
  >;
  if (!title || !category || !description) {
    res.status(400).json({ error: 'Campaign title, category, and description are required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO donation_campaigns (title, division_id, category, goal_amount_php, is_restricted, description)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(
      String(title).trim(),
      divisionId ? Number(divisionId) : null,
      String(category).trim(),
      Number(goalAmountPhp || 0),
      isRestricted ? 1 : 0,
      String(description).trim(),
    );
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.post('/donations/:id/verify', requirePermission('finance.verify'), (req: AuthRequest, res) => {
  const donationId = Number(req.params.id);
  const { decision } = req.body as { decision?: 'Verified' | 'Rejected' };
  const donation = toPlain(db.prepare('SELECT * FROM donations WHERE id = ?').get(donationId)) as
    | { id: number; recorded_by: number | null; user_id: number | null; amount_php: number }
    | undefined;

  if (!donation) {
    res.status(404).json({ error: 'Donation record not found.' });
    return;
  }

  // Enforce separation of duties whenever multiple finance verifiers exist
  const verifierCount = (
    db
      .prepare(`
        SELECT COUNT(DISTINCT ur.user_id) AS cnt
        FROM user_roles ur
        JOIN role_permissions rp ON rp.role_id = ur.role_id
        JOIN permissions p ON p.id = rp.permission_id
        WHERE p.key = 'finance.verify'
      `)
      .get() as { cnt: number }
  ).cnt;

  if (donation.recorded_by && donation.recorded_by === req.authUser!.id && verifierCount > 1) {
    res.status(403).json({
      error: 'Separation of duties policy: You cannot verify a donation transaction you recorded.',
    });
    return;
  }

  const newStatus = decision === 'Rejected' ? 'Rejected' : 'Verified';
  const receiptNumber = newStatus === 'Verified' ? `GOTHG-RCPT-${new Date().getFullYear()}-${String(donationId).padStart(5, '0')}` : null;

  db.prepare(`
    UPDATE donations
    SET status = ?,
        receipt_number = COALESCE(receipt_number, ?),
        verified_by = ?,
        verified_at = datetime('now')
    WHERE id = ?
  `).run(newStatus, receiptNumber, req.authUser!.id, donationId);

  if (donation.user_id && newStatus === 'Verified') {
    createNotification(
      donation.user_id,
      'Official Donation Receipt Issued',
      `Your donation of PHP ${donation.amount_php.toLocaleString()} has been verified. Receipt: ${receiptNumber}`,
    );
  }

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'DONATION_VERIFICATION_DECISION',
    targetType: 'donation',
    targetId: donationId,
    approvalStatus: newStatus,
    evidence: { receiptNumber, amountPhp: donation.amount_php },
    ipAddress: req.ip,
  });

  res.json({ ok: true, status: newStatus, receiptNumber });
});

apiRouter.post('/financial-records', requirePermission('finance.record'), (req: AuthRequest, res) => {
  const { recordType, category, programId, amountPhp, description } = req.body as Record<
    string,
    string | number | undefined
  >;
  if (!recordType || !category || !amountPhp || !description) {
    res.status(400).json({ error: 'All financial record fields are required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO financial_records (record_type, category, program_id, amount_php, description, recorded_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(String(recordType), String(category), programId ? Number(programId) : null, Number(amountPhp), String(description).trim(), req.authUser!.id);
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.post('/financial-records/:id/approve', requirePermission('finance.verify'), (req: AuthRequest, res) => {
  const recId = Number(req.params.id);
  db.prepare("UPDATE financial_records SET status = 'Approved', approved_by = ?, approved_at = datetime('now') WHERE id = ?").run(
    req.authUser!.id,
    recId,
  );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'FINANCIAL_ALLOCATION_APPROVED',
    targetType: 'financial_record',
    targetId: recId,
    approvalStatus: 'Approved',
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

// ============================================================
// FUNDING & STRATEGIC PARTNERSHIPS COMMAND CENTER (SECTION 17)
// ============================================================
apiRouter.get('/funding/command-center', requirePermission('funding.manage'), (_req, res) => {
  const opportunities = toPlainList(db.prepare('SELECT * FROM funding_opportunities ORDER BY id DESC').all());
  const applications = toPlainList(
    db
      .prepare(`
        SELECT fa.*, fo.title AS opportunity_title, fo.funder_name, p.title AS program_title, p.program_code
        FROM funding_applications fa
        JOIN funding_opportunities fo ON fo.id = fa.opportunity_id
        LEFT JOIN programs p ON p.id = fa.program_id
        ORDER BY fa.updated_at DESC
      `)
      .all(),
  );
  const partnerships = toPlainList(db.prepare('SELECT * FROM partnerships ORDER BY created_at DESC').all());
  const grantDocuments = toPlainList(
    db
      .prepare(`
        SELECT gd.*, p.title AS program_title, fo.title AS opportunity_title, u.full_name AS author_name
        FROM grant_documents gd
        LEFT JOIN programs p ON p.id = gd.program_id
        LEFT JOIN funding_opportunities fo ON fo.id = gd.opportunity_id
        LEFT JOIN users u ON u.id = gd.created_by
        ORDER BY gd.updated_at DESC
      `)
      .all(),
  );
  res.json({
    opportunities,
    applications,
    partnerships,
    grantDocuments,
    pipelineStages: FUNDING_PIPELINE_STAGES,
    documentTypes: GRANT_DOCUMENT_TYPES,
  });
});

apiRouter.get('/funding/matches', requirePermission('funding.manage'), (req, res) => {
  const programId = req.query.programId ? Number(req.query.programId) : undefined;
  const opportunityId = req.query.opportunityId ? Number(req.query.opportunityId) : undefined;
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const matches = evaluateFundingMatches({ programId, opportunityId, limit });
  res.json({ matches });
});

apiRouter.post('/funding/opportunities', requirePermission('funding.manage'), (req: AuthRequest, res) => {
  const b = req.body as Record<string, any>;
  if (!b.title || !b.funderName || !b.eligibilityNotes) {
    res.status(400).json({ error: 'Title, funder name, and eligibility notes are required.' });
    return;
  }
  const sdgList = Array.isArray(b.sdgNumbers) ? b.sdgNumbers.map(Number) : [];
  const info = db
    .prepare(`
      INSERT INTO funding_opportunities (
        title, funder_name, division_id, potential_amount_php, deadline, eligibility_notes, created_by,
        official_program_name, source_url, funding_category, geographic_eligibility,
        eligible_applicant_types, funding_range_text, required_documents, application_process,
        sdg_numbers_json, eligibility_assessment, verification_date, source_reliability
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      String(b.title).trim(),
      String(b.funderName).trim(),
      b.divisionId ? Number(b.divisionId) : null,
      Number(b.potentialAmountPhp || 0),
      b.deadline ? String(b.deadline) : null,
      String(b.eligibilityNotes).trim(),
      req.authUser!.id,
      String(b.officialProgramName || b.title).trim(),
      String(b.sourceUrl || '').trim(),
      String(b.fundingCategory || 'Institutional Grant').trim(),
      String(b.geographicEligibility || 'Philippines').trim(),
      String(b.eligibleApplicantTypes || 'Non-stock Non-profit / FBO / NGO').trim(),
      String(b.fundingRangeText || 'Subject to Call Guidelines').trim(),
      String(b.requiredDocuments || 'SEC Registration, Board Resolution, Proposal, Budget').trim(),
      String(b.applicationProcess || 'Verify official call prior to drafting.').trim(),
      JSON.stringify(sdgList),
      String(b.eligibilityAssessment || 'Requires Further Verification').trim(),
      String(b.verificationDate || new Date().toISOString().slice(0, 10)),
      String(b.sourceReliability || 'Unverified — Requires Official Confirmation').trim(),
    );
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.patch('/funding/opportunities/:id', requirePermission('funding.manage'), (req: AuthRequest, res) => {
  const b = req.body as Record<string, any>;
  db.prepare(`
    UPDATE funding_opportunities
    SET status = COALESCE(?, status),
        eligibility_assessment = COALESCE(?, eligibility_assessment),
        source_reliability = COALESCE(?, source_reliability),
        verification_date = COALESCE(?, verification_date),
        deadline = COALESCE(?, deadline),
        source_url = COALESCE(?, source_url)
    WHERE id = ?
  `).run(
    b.status || null,
    b.eligibilityAssessment || null,
    b.sourceReliability || null,
    b.verificationDate || null,
    b.deadline || null,
    b.sourceUrl || null,
    Number(req.params.id),
  );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'FUNDING_OPPORTUNITY_UPDATED',
    targetType: 'funding_opportunity',
    targetId: Number(req.params.id),
    approvalStatus: b.eligibilityAssessment || b.status || 'Updated',
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.post('/funding/applications', requirePermission('funding.manage'), (req: AuthRequest, res) => {
  const { opportunityId, programId, requestedAmountPhp, stage, pipelineStage, reportingDeadline, deliverableNotes } = req.body as Record<
    string,
    string | number | undefined
  >;
  if (!opportunityId || !requestedAmountPhp) {
    res.status(400).json({ error: 'Opportunity and requested amount are required.' });
    return;
  }
  const targetPipeline =
    pipelineStage && FUNDING_PIPELINE_STAGES.includes(String(pipelineStage) as any)
      ? String(pipelineStage)
      : '2. Eligibility analysis';
  const legacyStage = stage ? String(stage) : 'Under Assessment';

  let score = 0;
  let eligibilityStatus = 'Requires further verification';
  let explanationJson = '{}';
  if (programId) {
    const matches = evaluateFundingMatches({ programId: Number(programId), opportunityId: Number(opportunityId), limit: 1 });
    if (matches[0]) {
      score = matches[0].score;
      eligibilityStatus = matches[0].eligibilityStatus;
      explanationJson = JSON.stringify({ breakdown: matches[0].breakdown, pros: matches[0].pros, gaps: matches[0].gaps });
    }
  }

  const info = db
    .prepare(`
      INSERT INTO funding_applications (
        opportunity_id, program_id, requested_amount_php, stage, pipeline_stage,
        eligibility_score, eligibility_status, match_explanation_json,
        reporting_deadline, deliverable_notes, submitted_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      Number(opportunityId),
      programId ? Number(programId) : null,
      Number(requestedAmountPhp),
      legacyStage,
      targetPipeline,
      score,
      eligibilityStatus,
      explanationJson,
      reportingDeadline ? String(reportingDeadline) : null,
      deliverableNotes ? String(deliverableNotes).trim() : null,
      req.authUser!.id,
    );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'FUNDING_APPLICATION_CREATED',
    targetType: 'funding_application',
    targetId: Number(info.lastInsertRowid),
    approvalStatus: targetPipeline,
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid), score, eligibilityStatus });
});

apiRouter.patch('/funding/applications/:id', requirePermission('funding.manage'), (req: AuthRequest, res) => {
  const { stage, pipelineStage, approvedAmountPhp, receivedAmountPhp, deliverableNotes } = req.body as {
    stage?: string;
    pipelineStage?: string;
    approvedAmountPhp?: number;
    receivedAmountPhp?: number;
    deliverableNotes?: string;
  };
  const appId = Number(req.params.id);
  const financialStage =
    stage === 'Approved' ||
    pipelineStage === '9. Approved' ||
    pipelineStage === '10. MOA / Grant agreement' ||
    pipelineStage === '11. Fund disbursement & receipt' ||
    Number(approvedAmountPhp || 0) > 0 ||
    Number(receivedAmountPhp || 0) > 0;

  if (
    financialStage &&
    !req.authUser!.roles.includes('super_administrator') &&
    !req.authUser!.roles.includes('executive_director') &&
    !req.authUser!.roles.includes('finance_officer')
  ) {
    res.status(403).json({ error: 'Only Executive Director, Finance Officer, or Super Admin can record approved or received grant funds.' });
    return;
  }

  let mappedLegacyStage = stage || null;
  if (!mappedLegacyStage && pipelineStage) {
    if (pipelineStage.startsWith('1.') || pipelineStage.startsWith('2.') || pipelineStage.startsWith('3.')) mappedLegacyStage = 'Under Assessment';
    else if (pipelineStage.startsWith('4.') || pipelineStage.startsWith('5.') || pipelineStage.startsWith('6.')) mappedLegacyStage = 'In Preparation';
    else if (pipelineStage.startsWith('7.') || pipelineStage.startsWith('8.')) mappedLegacyStage = 'Submitted';
    else if (pipelineStage.startsWith('9.') || pipelineStage.startsWith('10.') || pipelineStage.startsWith('11.')) mappedLegacyStage = 'Approved';
    else if (pipelineStage.startsWith('12.') || pipelineStage.startsWith('13.')) mappedLegacyStage = 'Completed';
  }

  db.prepare(`
    UPDATE funding_applications
    SET stage = COALESCE(?, stage),
        pipeline_stage = COALESCE(?, pipeline_stage),
        approved_amount_php = COALESCE(?, approved_amount_php),
        received_amount_php = COALESCE(?, received_amount_php),
        deliverable_notes = COALESCE(?, deliverable_notes),
        approved_by = CASE WHEN ? IN ('Approved', 'Completed') THEN ? ELSE approved_by END,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    mappedLegacyStage,
    pipelineStage || null,
    approvedAmountPhp !== undefined ? Number(approvedAmountPhp) : null,
    receivedAmountPhp !== undefined ? Number(receivedAmountPhp) : null,
    deliverableNotes || null,
    mappedLegacyStage,
    req.authUser!.id,
    appId,
  );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'FUNDING_APPLICATION_UPDATED',
    targetType: 'funding_application',
    targetId: appId,
    approvalStatus: pipelineStage || mappedLegacyStage || 'Updated',
    evidence: { approvedAmountPhp, receivedAmountPhp },
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

// ============================================================
// GRANT PROPOSAL GENERATOR & DOCUMENT WORKFLOW (SECTION 9)
// ============================================================
apiRouter.post('/grant-documents/draft-template', requirePermission('funding.manage'), (req: AuthRequest, res) => {
  const { docType, programId, opportunityId, additionalNotes } = req.body as {
    docType?: string;
    programId?: number;
    opportunityId?: number;
    additionalNotes?: string;
  };
  if (!docType || !GRANT_DOCUMENT_TYPES.includes(docType as any)) {
    res.status(400).json({ error: 'Valid grant document type is required.' });
    return;
  }
  const draft = buildVerifiedGrantOutline({
    docType,
    programId: programId ? Number(programId) : null,
    opportunityId: opportunityId ? Number(opportunityId) : null,
    additionalNotes,
  });
  const info = db
    .prepare(`
      INSERT INTO grant_documents (
        doc_type, title, program_id, opportunity_id, content_markdown,
        verification_status, generated_by_ai, created_by
      ) VALUES (?, ?, ?, ?, ?, 'Draft', 0, ?)
    `)
    .run(
      docType,
      draft.title,
      programId ? Number(programId) : null,
      opportunityId ? Number(opportunityId) : null,
      draft.contentMarkdown,
      req.authUser!.id,
    );
  const docId = Number(info.lastInsertRowid);
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'GRANT_TEMPLATE_DRAFTED',
    targetType: 'grant_document',
    targetId: docId,
    approvalStatus: 'Draft',
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: docId, title: draft.title, contentMarkdown: draft.contentMarkdown, verificationStatus: 'Draft' });
});

apiRouter.post('/grant-documents/generate-ai', requirePermission('funding.manage'), async (req: AuthRequest, res) => {
  const { docType, programId, opportunityId, additionalNotes } = req.body as {
    docType?: string;
    programId?: number;
    opportunityId?: number;
    additionalNotes?: string;
  };
  if (!docType) {
    res.status(400).json({ error: 'Grant document type is required.' });
    return;
  }
  try {
    const result = await generateAiGrantDocument({
      user: req.authUser!,
      docType,
      programId: programId ? Number(programId) : null,
      opportunityId: opportunityId ? Number(opportunityId) : null,
      additionalNotes,
      ipAddress: req.ip,
    });
    res.status(201).json({ ok: true, ...result });
  } catch (err: any) {
    const msg = err?.message || 'Grant document generation failed.';
    res.status(msg.includes('not configured') ? 503 : 400).json({ error: msg });
  }
});

apiRouter.patch('/grant-documents/:id', requirePermission('funding.manage'), (req: AuthRequest, res) => {
  const { title, contentMarkdown, verificationStatus, reviewNotes } = req.body as {
    title?: string;
    contentMarkdown?: string;
    verificationStatus?: string;
    reviewNotes?: string;
  };
  if (
    verificationStatus === 'Approved' &&
    !req.authUser!.roles.includes('super_administrator') &&
    !req.authUser!.roles.includes('executive_director') &&
    !req.authUser!.roles.includes('program_director')
  ) {
    res.status(403).json({ error: 'Only Executive Director, Program Director, or Super Admin can approve grant documents.' });
    return;
  }
  db.prepare(`
    UPDATE grant_documents
    SET title = COALESCE(?, title),
        content_markdown = COALESCE(?, content_markdown),
        verification_status = COALESCE(?, verification_status),
        review_notes = COALESCE(?, review_notes),
        reviewed_by = CASE WHEN ? IN ('Reviewed', 'Approved', 'Needs Revision') THEN ? ELSE reviewed_by END,
        reviewed_at = CASE WHEN ? IN ('Reviewed', 'Approved', 'Needs Revision') THEN datetime('now') ELSE reviewed_at END,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title || null,
    contentMarkdown || null,
    verificationStatus || null,
    reviewNotes || null,
    verificationStatus || null,
    req.authUser!.id,
    verificationStatus || null,
    Number(req.params.id),
  );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'GRANT_DOCUMENT_UPDATED',
    targetType: 'grant_document',
    targetId: Number(req.params.id),
    approvalStatus: verificationStatus || 'Draft',
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.post('/partnerships', requirePermission('funding.manage'), (req: AuthRequest, res) => {
  const { organizationName, partnerType, contactPerson, contactEmail, divisionId, dueDiligenceStatus, moaStatus, status, notes } =
    req.body as Record<string, string | number | undefined>;
  if (!organizationName || !partnerType || !contactPerson || !contactEmail) {
    res.status(400).json({ error: 'Organization, partner type, contact person, and email are required.' });
    return;
  }
  const info = db
    .prepare(`
      INSERT INTO partnerships (
        organization_name, partner_type, contact_person, contact_email, division_id,
        due_diligence_status, moa_status, status, notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      String(organizationName).trim(),
      String(partnerType).trim(),
      String(contactPerson).trim(),
      String(contactEmail).trim().toLowerCase(),
      divisionId ? Number(divisionId) : null,
      String(dueDiligenceStatus || 'Pending Review'),
      String(moaStatus || 'Draft'),
      String(status || 'Prospective'),
      notes ? String(notes).trim() : null,
      req.authUser!.id,
    );
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

// ============================================================
// AI INNOVATION NETWORK & ORCHESTRATOR (SECTIONS 5–9)
// ============================================================
apiRouter.get('/ai/agents', requireAuth, (_req, res) => {
  const agents = toPlainList(db.prepare('SELECT * FROM ai_agents ORDER BY agent_code ASC').all()).map((a: any) => ({
    ...a,
    authorizedRoles: JSON.parse(a.authorized_roles_json || '[]'),
    availableTools: JSON.parse(a.available_tools_json || '[]'),
    approvedDataSources: JSON.parse(a.approved_data_sources_json || '[]'),
    assignedTasks: JSON.parse(a.assigned_tasks_json || '[]'),
    performanceMetrics: JSON.parse(a.performance_metrics_json || '{}'),
  }));
  const providerStatus = getAIProviderStatus();
  res.json({ agents, providerStatus });
});

apiRouter.patch('/ai/agents/:code', requirePermission('ai.approvals.decide'), (req: AuthRequest, res) => {
  const code = String(req.params.code);
  const { humanSupervisor, securityClassification, testingStatus, deploymentStatus, executionStatus } = req.body as Record<string, string | undefined>;
  db.prepare(`
    UPDATE ai_agents
    SET human_supervisor = COALESCE(?, human_supervisor),
        security_classification = COALESCE(?, security_classification),
        testing_status = COALESCE(?, testing_status),
        deployment_status = COALESCE(?, deployment_status),
        execution_status = COALESCE(?, execution_status),
        updated_at = datetime('now')
    WHERE agent_code = ?
  `).run(humanSupervisor || null, securityClassification || null, testingStatus || null, deploymentStatus || null, executionStatus || null, code);

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'AI_AGENT_GOVERNANCE_UPDATED',
    targetType: 'ai_agent',
    targetId: code,
    evidence: { testingStatus, deploymentStatus, executionStatus },
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.post('/ai/orchestrate', requirePermission('ai.orchestrator.use'), async (req: AuthRequest, res) => {
  const { agentCode, prompt } = req.body as { agentCode?: string; prompt?: string };
  if (!agentCode || !prompt) {
    res.status(400).json({ error: 'Agent code and prompt are required.' });
    return;
  }
  try {
    const result = await orchestrateAgentExecution({
      user: req.authUser!,
      agentCode,
      prompt,
      ipAddress: req.ip,
    });
    res.json(result);
  } catch (err: any) {
    const message = err?.message || 'AI execution failed.';
    const status = message.startsWith('Forbidden') ? 403 : message.includes('not configured') ? 503 : 400;
    res.status(status).json({ error: message });
  }
});

apiRouter.get('/ai/executions', requireAuth, (req: AuthRequest, res) => {
  const canAuditAll =
    req.authUser!.roles.includes('super_administrator') || req.authUser!.permissions.includes('ai.approvals.decide') || req.authUser!.permissions.includes('audit.view');
  const rows = canAuditAll
    ? toPlainList(
        db
          .prepare(`
            SELECT ae.*, u.full_name AS requester_name, u.email AS requester_email, ag.name AS agent_name
            FROM ai_agent_executions ae
            JOIN users u ON u.id = ae.user_id
            JOIN ai_agents ag ON ag.agent_code = ae.agent_code
            ORDER BY ae.created_at DESC
            LIMIT 50
          `)
          .all(),
      )
    : toPlainList(
        db
          .prepare(`
            SELECT ae.*, u.full_name AS requester_name, ag.name AS agent_name
            FROM ai_agent_executions ae
            JOIN users u ON u.id = ae.user_id
            JOIN ai_agents ag ON ag.agent_code = ae.agent_code
            WHERE ae.user_id = ?
            ORDER BY ae.created_at DESC
            LIMIT 30
          `)
          .all(req.authUser!.id),
      );

  const usageSummary = toPlain(
    db
      .prepare(`
        SELECT COUNT(*) AS totalExecutions,
               COALESCE(SUM(estimated_tokens), 0) AS totalTokens,
               COALESCE(AVG(latency_ms), 0) AS avgLatencyMs
        FROM ai_usage_records
      `)
      .get(),
  );
  res.json({ executions: rows, usageSummary });
});

apiRouter.post('/ai/executions/:id/decide', requirePermission('ai.approvals.decide'), (req: AuthRequest, res) => {
  const execId = Number(req.params.id);
  const { decision, notes } = req.body as { decision?: 'Approved' | 'Rejected'; notes?: string };
  if (!decision || !['Approved', 'Rejected'].includes(decision)) {
    res.status(400).json({ error: 'Decision must be Approved or Rejected.' });
    return;
  }
  const execRow = toPlain(db.prepare('SELECT user_id, agent_code FROM ai_agent_executions WHERE id = ?').get(execId)) as
    | { user_id: number; agent_code: string }
    | undefined;
  if (!execRow) {
    res.status(404).json({ error: 'AI execution record not found.' });
    return;
  }

  db.prepare(`
    UPDATE ai_agent_executions
    SET approval_status = ?, approved_by = ?, approved_at = datetime('now'), approval_notes = ?
    WHERE id = ?
  `).run(decision, req.authUser!.id, notes?.trim() || null, execId);

  createNotification(
    execRow.user_id,
    `AI Proposal ${decision}`,
    `Execution #${execId} (${execRow.agent_code}) was ${decision.toLowerCase()} by ${req.authUser!.fullName}.`,
  );

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'AI_HUMAN_APPROVAL_DECISION',
    targetType: 'ai_agent_execution',
    targetId: execId,
    approvalStatus: decision,
    evidence: { notes },
    ipAddress: req.ip,
  });

  res.json({ ok: true, approvalStatus: decision });
});

// ============================================================
// PRIVATE VAULT DOCUMENT STORAGE (SECTION 19)
// ============================================================
apiRouter.get('/documents', requireAuth, (req: AuthRequest, res) => {
  const canSeePrivate =
    req.authUser!.roles.includes('super_administrator') || req.authUser!.permissions.includes('documents.manage');
  const rows = canSeePrivate
    ? toPlainList(
        db
          .prepare(`
            SELECT d.*, u.full_name AS uploader_name, pd.name AS division_name
            FROM documents d
            JOIN users u ON u.id = d.uploaded_by
            LEFT JOIN program_divisions pd ON pd.id = d.division_id
            ORDER BY d.created_at DESC
          `)
          .all(),
      )
    : toPlainList(
        db
          .prepare(`
            SELECT d.*, u.full_name AS uploader_name, pd.name AS division_name
            FROM documents d
            JOIN users u ON u.id = d.uploaded_by
            LEFT JOIN program_divisions pd ON pd.id = d.division_id
            WHERE d.is_public = 1
            ORDER BY d.created_at DESC
          `)
          .all(),
      );
  res.json({ documents: rows });
});

apiRouter.post('/documents', requirePermission('documents.manage'), (req: AuthRequest, res) => {
  const { title, category, divisionId, originalFilename, mimeType, base64Content, isPublic } = req.body as {
    title?: string;
    category?: string;
    divisionId?: number;
    originalFilename?: string;
    mimeType?: string;
    base64Content?: string;
    isPublic?: boolean;
  };
  if (!title || !category || !originalFilename || !mimeType || !base64Content) {
    res.status(400).json({ error: 'Title, category, filename, MIME type, and file content are required.' });
    return;
  }

  try {
    const saved = savePrivateDocument({ originalFilename, mimeType, base64Content });
    const existingVersionRow = toPlain(
      db.prepare('SELECT MAX(version) AS max_ver FROM documents WHERE title = ?').get(title.trim()) as {
        max_ver: number | null;
      },
    );
    const version = (existingVersionRow?.max_ver || 0) + 1;

    const info = db
      .prepare(`
        INSERT INTO documents (
          title, category, division_id, original_filename, stored_filename,
          mime_type, size_bytes, version, is_public, checksum_sha256, uploaded_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        title.trim(),
        category.trim(),
        divisionId || null,
        originalFilename.trim(),
        saved.storedFilename,
        mimeType,
        saved.sizeBytes,
        version,
        isPublic ? 1 : 0,
        saved.checksumSha256,
        req.authUser!.id,
      );

    logAuditEvent({
      actorUserId: req.authUser!.id,
      actorEmail: req.authUser!.email,
      action: 'DOCUMENT_UPLOADED',
      targetType: 'document',
      targetId: Number(info.lastInsertRowid),
      evidence: { title: title.trim(), version, checksumSha256: saved.checksumSha256, isPublic: Boolean(isPublic) },
      ipAddress: req.ip,
    });
    res.status(201).json({ ok: true, id: Number(info.lastInsertRowid), version });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Document upload failed.' });
  }
});

apiRouter.post('/documents/:id/sign', (req: AuthRequest, res) => {
  const docId = Number(req.params.id);
  const doc = toPlain(db.prepare('SELECT id, is_public FROM documents WHERE id = ?').get(docId)) as
    | { id: number; is_public: number }
    | undefined;
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }
  if (!doc.is_public) {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required for private documents.' });
      return;
    }
    const allowed =
      req.authUser.roles.includes('super_administrator') || req.authUser.permissions.includes('documents.manage');
    if (!allowed) {
      res.status(403).json({ error: 'Forbidden: Missing documents.manage permission.' });
      return;
    }
  }
  const token = createSignedDownloadToken(docId, req.authUser?.id || 0, 300);
  res.json({ signedUrl: `/api/documents/${docId}/download?token=${encodeURIComponent(token)}`, expiresInSeconds: 300 });
});

apiRouter.get('/documents/:id/download', (req: AuthRequest, res) => {
  const docId = Number(req.params.id);
  const token = String(req.query.token || '');
  const verified = verifySignedDownloadToken(token, docId);
  if (!verified) {
    res.status(403).json({ error: 'Invalid or expired download token.' });
    return;
  }

  const doc = toPlain(db.prepare('SELECT * FROM documents WHERE id = ?').get(docId)) as
    | { id: number; original_filename: string; stored_filename: string; mime_type: string }
    | undefined;
  if (!doc) {
    res.status(404).json({ error: 'Document not found.' });
    return;
  }

  const filePath = resolveVaultFile(doc.stored_filename);
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: 'Stored file missing from vault.' });
    return;
  }

  logAuditEvent({
    actorUserId: verified.userId || null,
    action: 'DOCUMENT_DOWNLOADED',
    targetType: 'document',
    targetId: docId,
    ipAddress: req.ip,
  });

  res.setHeader('Content-Type', doc.mime_type);
  res.setHeader('Content-Disposition', `attachment; filename="${doc.original_filename.replace(/"/g, '')}"`);
  fs.createReadStream(filePath).pipe(res);
});

// ============================================================
// ADMINISTRATION, RBAC, GOVERNANCE, ROADMAP & REPORTING
// ============================================================
apiRouter.get('/admin/dashboard', requirePermission('admin.portal.view'), (_req, res) => {
  const metrics = toPlain(
    db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM members) AS totalMembers,
          (SELECT COUNT(*) FROM volunteers WHERE status = 'Active') AS activeVolunteers,
          (SELECT COUNT(*) FROM programs WHERE deleted_at IS NULL AND status IN ('Active', 'Approved')) AS activePrograms,
          (SELECT COUNT(*) FROM programs WHERE deleted_at IS NULL) AS totalPrograms,
          (SELECT COUNT(*) FROM events WHERE status != 'Cancelled') AS upcomingEvents,
          (SELECT COUNT(*) FROM program_participants) + (SELECT COUNT(*) FROM event_registrations) AS totalRegistrations,
          (SELECT COUNT(*) FROM community_assistance_requests) AS assistanceRequests,
          (SELECT COUNT(*) FROM course_enrollments) AS educationEnrollments,
          (SELECT COALESCE(SUM(amount_php), 0) FROM donations WHERE status = 'Verified') AS verifiedDonationsPhp,
          (SELECT COALESCE(SUM(amount_php), 0) FROM donations WHERE status = 'Pending Verification') AS pendingDonationsPhp,
          (SELECT COUNT(*) FROM funding_applications) AS fundingApplications,
          (SELECT COUNT(*) FROM partnerships) AS partnershipRecords,
          (SELECT COUNT(*) FROM ai_agent_executions) AS aiExecutions,
          (SELECT COUNT(*) FROM ai_agent_executions WHERE approval_status = 'Pending Human Approval') AS pendingAiApprovals
      `)
      .get(),
  );

  const divisionBreakdown = toPlainList(
    db
      .prepare(`
        SELECT pd.id, pd.code, pd.name, pd.short_name,
               (SELECT COUNT(*) FROM programs p WHERE p.division_id = pd.id AND p.deleted_at IS NULL) AS programCount,
               (SELECT COUNT(*) FROM events e WHERE e.division_id = pd.id) AS eventCount
        FROM program_divisions pd
        ORDER BY pd.id ASC
      `)
      .all(),
  );

  res.json({ metrics, divisionBreakdown, integrations: getIntegrationStatus() });
});

apiRouter.get('/admin/users', requirePermission('users.manage'), (_req, res) => {
  const users = toPlainList(
    db
      .prepare(`
        SELECT id, email, full_name, email_verified, mfa_enabled, status, last_login_at, created_at
        FROM users
        WHERE deleted_at IS NULL
        ORDER BY created_at DESC
      `)
      .all(),
  ).map((u: any) => {
    const roles = toPlainList(
      db
        .prepare('SELECT r.slug, r.name FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ?')
        .all(u.id),
    );
    return { ...u, roles };
  });

  const allRoles = toPlainList(db.prepare('SELECT * FROM roles ORDER BY rank DESC').all());
  const allPermissions = toPlainList(db.prepare('SELECT * FROM permissions ORDER BY category, key').all());
  res.json({ users, roles: allRoles, permissions: allPermissions });
});

apiRouter.put('/admin/users/:id/roles', requirePermission('users.manage'), (req: AuthRequest, res) => {
  const targetUserId = Number(req.params.id);
  const { roleSlugs } = req.body as { roleSlugs?: string[] };
  if (!Array.isArray(roleSlugs) || roleSlugs.length === 0) {
    res.status(400).json({ error: 'At least one role must be assigned.' });
    return;
  }

  db.prepare('DELETE FROM user_roles WHERE user_id = ?').run(targetUserId);
  for (const slug of roleSlugs) {
    assignRoleToUser(targetUserId, slug, req.authUser!.id);
  }

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'USER_ROLES_UPDATED',
    targetType: 'user',
    targetId: targetUserId,
    approvalStatus: 'Authorized',
    evidence: { roleSlugs },
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.get('/admin/audit-logs', requirePermission('audit.view'), (_req, res) => {
  const logs = toPlainList(db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 150').all());
  const checklist = toPlainList(db.prepare('SELECT * FROM compliance_checklist ORDER BY code ASC').all());
  const dsr = toPlainList(db.prepare('SELECT * FROM data_subject_requests ORDER BY created_at DESC').all());
  const incidents = toPlainList(db.prepare('SELECT * FROM security_incidents ORDER BY created_at DESC').all());
  res.json({ logs, checklist, dataSubjectRequests: dsr, incidents });
});

apiRouter.post('/admin/incidents', requirePermission('privacy.manage'), (req: AuthRequest, res) => {
  const { title, severity, description } = req.body as { title?: string; severity?: string; description?: string };
  if (!title || !severity || !description) {
    res.status(400).json({ error: 'Title, severity, and description are required.' });
    return;
  }
  const info = db
    .prepare('INSERT INTO security_incidents (title, severity, description, reported_by) VALUES (?, ?, ?, ?)')
    .run(title.trim(), severity.trim(), description.trim(), req.authUser!.id);
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'SECURITY_INCIDENT_LOGGED',
    targetType: 'security_incident',
    targetId: Number(info.lastInsertRowid),
    evidence: { severity },
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid) });
});

apiRouter.patch('/admin/dsr/:id', requirePermission('privacy.manage'), (req: AuthRequest, res) => {
  const { status, resolutionNotes } = req.body as { status?: string; resolutionNotes?: string };
  db.prepare(`
    UPDATE data_subject_requests
    SET status = COALESCE(?, status),
        resolution_notes = COALESCE(?, resolution_notes),
        handled_by = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(status || null, resolutionNotes || null, req.authUser!.id, Number(req.params.id));
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'RA10173_DSR_UPDATED',
    targetType: 'data_subject_request',
    targetId: Number(req.params.id),
    approvalStatus: status || 'Updated',
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.get('/admin/roadmap', requirePermission('admin.portal.view'), (_req, res) => {
  const phases = toPlainList(db.prepare('SELECT * FROM roadmap_phases ORDER BY phase_number ASC').all());
  const gates = toPlainList(db.prepare('SELECT * FROM release_gates ORDER BY gate_number ASC').all());
  res.json({ phases, releaseGates: gates });
});

apiRouter.patch('/admin/roadmap/:phaseNumber', requirePermission('settings.manage'), (req: AuthRequest, res) => {
  const { status } = req.body as { status?: string };
  if (!status || !['Planned', 'In Progress', 'Completed', 'On Hold'].includes(status)) {
    res.status(400).json({ error: 'Invalid phase status.' });
    return;
  }
  const phaseNumber = Number(req.params.phaseNumber);
  db.prepare("UPDATE roadmap_phases SET status = ?, updated_at = datetime('now') WHERE phase_number = ?").run(
    status,
    phaseNumber,
  );
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'ROADMAP_PHASE_UPDATED',
    targetType: 'roadmap_phase',
    targetId: phaseNumber,
    approvalStatus: status,
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.patch('/admin/release-gates/:gateNumber', requirePermission('settings.manage'), (req: AuthRequest, res) => {
  const { status, notes } = req.body as { status?: string; notes?: string };
  if (!status || !['Pending', 'In Review', 'Passed', 'Blocked'].includes(status)) {
    res.status(400).json({ error: 'Invalid gate status.' });
    return;
  }
  db.prepare(`
    UPDATE release_gates
    SET status = ?, notes = COALESCE(?, notes), verified_by = ?, verified_at = datetime('now')
    WHERE gate_number = ?
  `).run(status, notes || null, req.authUser!.id, Number(req.params.gateNumber));
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'RELEASE_GATE_UPDATED',
    targetType: 'release_gate',
    targetId: Number(req.params.gateNumber),
    approvalStatus: status,
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.get('/admin/settings', requirePermission('settings.manage'), (_req, res) => {
  const settings = toPlainList(db.prepare('SELECT key, value, updated_at FROM system_settings').all());
  res.json({ settings, integrations: getIntegrationStatus() });
});

apiRouter.put('/admin/settings', requirePermission('settings.manage'), (req: AuthRequest, res) => {
  const { key, value } = req.body as { key?: string; value?: string };
  if (!key || value === undefined) {
    res.status(400).json({ error: 'Setting key and value are required.' });
    return;
  }
  db.prepare(`
    INSERT INTO system_settings (key, value, updated_by, updated_at)
    VALUES (?, ?, ?, datetime('now'))
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = datetime('now')
  `).run(key, String(value), req.authUser!.id);
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'SYSTEM_SETTING_UPDATED',
    targetType: 'system_setting',
    targetId: key,
    evidence: { value: String(value) },
    ipAddress: req.ip,
  });
  res.json({ ok: true });
});

apiRouter.get('/admin/organization', requirePermission('admin.portal.view'), (_req, res) => {
  const org = toPlain(db.prepare('SELECT * FROM organizations LIMIT 1').get());
  res.json({ organization: org, integrations: getIntegrationStatus() });
});

apiRouter.put('/admin/organization', requirePermission('settings.manage'), (req: AuthRequest, res) => {
  const { contactPerson, officeAddress, contactEmail, mobilePhone, whatsappNumber } = req.body as {
    contactPerson?: string;
    officeAddress?: string;
    contactEmail?: string;
    mobilePhone?: string;
    whatsappNumber?: string;
  };
  if (!contactEmail || !mobilePhone || !whatsappNumber) {
    res.status(400).json({ error: 'Contact email, mobile phone, and WhatsApp number are required.' });
    return;
  }

  const cleanPerson = (contactPerson || ORG_INFO.contactPerson).trim();
  const cleanAddress = (officeAddress || ORG_INFO.officeAddress).trim();
  const normalizedEmail = contactEmail.trim().toLowerCase();
  const cleanMobile = mobilePhone.trim();
  const cleanWhatsapp = whatsappNumber.trim();

  db.exec('BEGIN IMMEDIATE;');
  try {
    db.prepare(`
      UPDATE organizations
      SET contact_person = ?, office_address = ?, contact_email = ?, mobile_phone = ?, whatsapp_number = ?, updated_at = datetime('now')
      WHERE reg_number = ?
    `).run(cleanPerson, cleanAddress, normalizedEmail, cleanMobile, cleanWhatsapp, ORG_INFO.regNumber);

    const upsert = db.prepare(`
      INSERT INTO system_settings (key, value, is_secret, updated_by, updated_at)
      VALUES (?, ?, 0, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = datetime('now')
    `);
    upsert.run('organization_contact_person', cleanPerson, req.authUser!.id);
    upsert.run('organization_office_address', cleanAddress, req.authUser!.id);
    upsert.run('organization_email', normalizedEmail, req.authUser!.id);
    upsert.run('organization_mobile_phone', cleanMobile, req.authUser!.id);
    upsert.run('organization_whatsapp_number', cleanWhatsapp, req.authUser!.id);
    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'ORGANIZATION_CONTACT_UPDATED',
    targetType: 'organization',
    targetId: ORG_INFO.regNumber,
    evidence: {
      contactPerson: cleanPerson,
      officeAddress: cleanAddress,
      contactEmail: normalizedEmail,
      mobilePhone: cleanMobile,
      whatsappNumber: cleanWhatsapp,
    },
    ipAddress: req.ip,
  });

  const updated = toPlain(db.prepare('SELECT * FROM organizations LIMIT 1').get());
  res.json({ ok: true, organization: updated });
});

apiRouter.get('/reports/export', requirePermission('reports.export'), (req, res) => {
  const format = String(req.query.format || 'csv').toLowerCase();
  const org = toPlain(db.prepare('SELECT * FROM organizations LIMIT 1').get()) as Record<string, unknown> | undefined;
  const programs = toPlainList(
    db
      .prepare(`
        SELECT p.program_code, p.title, pd.name AS division, p.status, p.budget_php, p.coordinator_name
        FROM programs p
        JOIN program_divisions pd ON pd.id = p.division_id
        WHERE p.deleted_at IS NULL
        ORDER BY p.division_id, p.created_at DESC
      `)
      .all(),
  ) as Array<Record<string, unknown>>;

  if (format === 'json') {
    res.json({
      generatedAt: new Date().toISOString(),
      organization: {
        legalName: org?.legal_name || ORG_INFO.legalName,
        operatingName: org?.operating_name || ORG_INFO.operatingName,
        regNumber: org?.reg_number || ORG_INFO.regNumber,
        contactPerson: org?.contact_person || ORG_INFO.contactPerson,
        officeAddress: org?.office_address || ORG_INFO.officeAddress,
        contactEmail: org?.contact_email || ORG_INFO.email,
        mobilePhone: org?.mobile_phone || ORG_INFO.mobilePhone,
      },
      programs,
    });
    return;
  }

  const header = ['Program Code', 'Title', 'Division', 'Status', 'Budget (PHP)', 'Coordinator'];
  const metaLine = `"${String(org?.legal_name || ORG_INFO.legalName)} (DBA: ${String(org?.operating_name || ORG_INFO.operatingName)})","Reg. No. ${String(org?.reg_number || ORG_INFO.regNumber)}","Contact Person: ${String(org?.contact_person || ORG_INFO.contactPerson)}","Address: ${String(org?.office_address || ORG_INFO.officeAddress)}","Mobile/WhatsApp: ${String(org?.mobile_phone || ORG_INFO.mobilePhone)}","Email: ${String(org?.contact_email || ORG_INFO.email)}"`;
  const lines = [
    metaLine,
    header.join(','),
    ...programs.map((p) =>
      [p.program_code, p.title, p.division, p.status, p.budget_php, p.coordinator_name]
        .map((val) => `"${String(val ?? '').replace(/"/g, '""')}"`)
        .join(','),
    ),
  ];

  res.setHeader('Content-Type', format === 'excel' ? 'application/vnd.ms-excel; charset=utf-8' : 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="gothg-impact-report.${format === 'excel' ? 'xls' : 'csv'}"`);
  res.send(lines.join('\n'));
});

// ============================================================
// BENEFICIARY & SERVICE DELIVERY TRACKING (RA 10173 PROTECTED)
// ============================================================
apiRouter.get('/beneficiaries/registry', requirePermission('outreach.beneficiaries.manage'), (req, res) => {
  const programId = req.query.programId ? Number(req.query.programId) : null;
  const beneficiaries = toPlainList(db.prepare('SELECT * FROM beneficiaries ORDER BY created_at DESC').all());
  const enrollments = programId
    ? toPlainList(
        db
          .prepare(`
            SELECT be.*, b.beneficiary_code, b.full_name, b.needs_category, p.title AS program_title, p.program_code
            FROM beneficiary_enrollments be
            JOIN beneficiaries b ON b.id = be.beneficiary_id
            JOIN programs p ON p.id = be.program_id
            WHERE be.program_id = ?
            ORDER BY be.enrolled_at DESC
          `)
          .all(programId),
      )
    : toPlainList(
        db
          .prepare(`
            SELECT be.*, b.beneficiary_code, b.full_name, b.needs_category, p.title AS program_title, p.program_code
            FROM beneficiary_enrollments be
            JOIN beneficiaries b ON b.id = be.beneficiary_id
            JOIN programs p ON p.id = be.program_id
            ORDER BY be.enrolled_at DESC
            LIMIT 100
          `)
          .all(),
      );
  res.json({ beneficiaries, enrollments });
});

apiRouter.post('/beneficiaries', requirePermission('outreach.beneficiaries.manage'), (req: AuthRequest, res) => {
  const { fullName, contactInfo, householdSize, needsCategory, consentRecorded } = req.body as Record<string, any>;
  if (!fullName || !needsCategory || !consentRecorded) {
    res.status(400).json({ error: 'Beneficiary name, needs category, and RA 10173 consent confirmation are required.' });
    return;
  }
  const code = `BEN-${Date.now().toString().slice(-6)}`;
  const info = db
    .prepare(`
      INSERT INTO beneficiaries (beneficiary_code, full_name, contact_info, household_size, needs_category, consent_recorded, created_by)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `)
    .run(code, String(fullName).trim(), contactInfo ? String(contactInfo).trim() : null, Number(householdSize || 1), String(needsCategory).trim(), req.authUser!.id);
  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'BENEFICIARY_REGISTERED',
    targetType: 'beneficiary',
    targetId: Number(info.lastInsertRowid),
    ipAddress: req.ip,
  });
  res.status(201).json({ ok: true, id: Number(info.lastInsertRowid), beneficiaryCode: code });
});

apiRouter.post('/beneficiaries/enrollments', requirePermission('outreach.beneficiaries.manage'), (req: AuthRequest, res) => {
  const { programId, beneficiaryId, serviceDelivered, attendanceCount, trainingCompleted, feedbackSummary } = req.body as Record<string, any>;
  if (!programId || !beneficiaryId || !serviceDelivered) {
    res.status(400).json({ error: 'Program, beneficiary, and service delivered are required.' });
    return;
  }
  db.prepare(`
    INSERT INTO beneficiary_enrollments (
      program_id, beneficiary_id, service_delivered, attendance_count, training_completed, feedback_summary, consent_verified, recorded_by
    ) VALUES (?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(program_id, beneficiary_id) DO UPDATE SET
      service_delivered = excluded.service_delivered,
      attendance_count = excluded.attendance_count,
      training_completed = excluded.training_completed,
      feedback_summary = COALESCE(excluded.feedback_summary, beneficiary_enrollments.feedback_summary)
  `).run(
    Number(programId),
    Number(beneficiaryId),
    String(serviceDelivered).trim(),
    Number(attendanceCount || 0),
    trainingCompleted ? 1 : 0,
    feedbackSummary ? String(feedbackSummary).trim() : null,
    req.authUser!.id,
  );
  res.status(201).json({ ok: true });
});

// ============================================================
// SDG IMPACT ANALYTICS & EXPORTS (PLANNED VS REPORTED VS VERIFIED)
// ============================================================
apiRouter.get('/impact/sdg-dashboard', requirePermission('admin.portal.view'), (_req, res) => {
  const sdgBreakdown = SDG_GOALS.map((g) => {
    const counts = toPlain(
      db
        .prepare(`
          SELECT
            COUNT(*) AS totalPrograms,
            SUM(CASE WHEN is_template = 1 THEN 1 ELSE 0 END) AS templateCount,
            SUM(CASE WHEN is_public = 1 AND status IN ('Approved', 'Active', 'Completed') THEN 1 ELSE 0 END) AS approvedOperationalCount,
            SUM(CASE WHEN is_ai_innovation = 1 THEN 1 ELSE 0 END) AS aiProgramsCount,
            COALESCE(SUM(estimated_budget_php), 0) AS plannedBudgetPhp
          FROM programs
          WHERE deleted_at IS NULL AND (primary_sdg = ? OR sdg_numbers_json LIKE ?)
        `)
        .get(g.sdgNumber, `%${g.sdgNumber}%`),
    ) as Record<string, number>;

    const indicators = toPlain(
      db
        .prepare(`
          SELECT
            COALESCE(SUM(pi.planned_target), 0) AS plannedTarget,
            COALESCE(SUM(pi.reported_value), 0) AS reportedValue,
            COALESCE(SUM(pi.verified_value), 0) AS verifiedValue
          FROM program_indicators pi
          JOIN programs p ON p.id = pi.program_id
          WHERE p.deleted_at IS NULL AND (pi.sdg_number = ? OR p.primary_sdg = ?)
        `)
        .get(g.sdgNumber, g.sdgNumber),
    ) as Record<string, number>;

    return {
      sdgNumber: g.sdgNumber,
      code: g.code,
      title: g.title,
      shortName: g.shortName,
      colorHex: g.colorHex,
      totalPrograms: Number(counts?.totalPrograms || 0),
      templateCount: Number(counts?.templateCount || 0),
      approvedOperationalCount: Number(counts?.approvedOperationalCount || 0),
      aiProgramsCount: Number(counts?.aiProgramsCount || 0),
      plannedBudgetPhp: Number(counts?.plannedBudgetPhp || 0),
      plannedTarget: Number(indicators?.plannedTarget || 0),
      reportedValue: Number(indicators?.reportedValue || 0),
      verifiedValue: Number(indicators?.verifiedValue || 0),
    };
  });

  const totals = toPlain(
    db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM programs WHERE deleted_at IS NULL AND is_template = 1) AS templateCatalogCount,
          (SELECT COUNT(*) FROM programs WHERE deleted_at IS NULL AND is_public = 1 AND status IN ('Approved', 'Active', 'Completed')) AS approvedPublicProgramsCount,
          (SELECT COUNT(*) FROM programs WHERE deleted_at IS NULL AND is_ai_innovation = 1) AS aiProgramsCount,
          (SELECT COALESCE(SUM(planned_php), 0) FROM program_budgets) AS totalPlannedBudgetPhp,
          (SELECT COALESCE(SUM(allocated_php), 0) FROM program_budgets) AS totalAllocatedBudgetPhp,
          (SELECT COALESCE(SUM(utilized_php), 0) FROM program_budgets) AS totalUtilizedBudgetPhp,
          (SELECT COALESCE(SUM(planned_target), 0) FROM program_indicators) AS totalPlannedTargets,
          (SELECT COALESCE(SUM(reported_value), 0) FROM program_indicators) AS totalReportedOutcomes,
          (SELECT COALESCE(SUM(verified_value), 0) FROM program_indicators) AS totalVerifiedOutcomes,
          (SELECT COUNT(*) FROM beneficiary_enrollments) AS enrolledBeneficiariesCount,
          (SELECT COUNT(*) FROM funding_opportunities) AS opportunitiesCount,
          (SELECT COUNT(*) FROM grant_documents) AS grantDocumentsCount,
          (SELECT COALESCE(SUM(potential_amount_php), 0) FROM funding_opportunities) AS potentialFundingPhp,
          (SELECT COALESCE(SUM(approved_amount_php), 0) FROM funding_applications WHERE stage IN ('Approved', 'Completed')) AS approvedGrantsPhp,
          (SELECT COALESCE(SUM(received_amount_php), 0) FROM funding_applications) AS verifiedGrantsReceivedPhp,
          (SELECT COALESCE(SUM(amount_php), 0) FROM donations WHERE status = 'Verified') AS verifiedDonationsPhp
      `)
      .get(),
  );

  res.json({ sdgBreakdown, totals });
});

apiRouter.get('/reports/sdg-export', requirePermission('reports.export'), (req, res) => {
  const format = String(req.query.format || 'csv').toLowerCase();
  const org = toPlain(db.prepare('SELECT * FROM organizations LIMIT 1').get()) as Record<string, unknown> | undefined;
  const rows = toPlainList(
    db
      .prepare(`
        SELECT p.program_code, p.title, p.primary_sdg, p.sector_category, p.is_ai_innovation,
               pd.name AS division, p.status, p.is_public, p.estimated_budget_php,
               COALESCE((SELECT SUM(pi.planned_target) FROM program_indicators pi WHERE pi.program_id = p.id), 0) AS planned_target,
               COALESCE((SELECT SUM(pi.reported_value) FROM program_indicators pi WHERE pi.program_id = p.id), 0) AS reported_value,
               COALESCE((SELECT SUM(pi.verified_value) FROM program_indicators pi WHERE pi.program_id = p.id), 0) AS verified_value
        FROM programs p
        JOIN program_divisions pd ON pd.id = p.division_id
        WHERE p.deleted_at IS NULL
        ORDER BY p.primary_sdg ASC, p.id ASC
      `)
      .all(),
  ) as Array<Record<string, unknown>>;

  if (format === 'json') {
    res.json({
      generatedAt: new Date().toISOString(),
      organization: {
        legalName: org?.legal_name || ORG_INFO.legalName,
        operatingName: org?.operating_name || ORG_INFO.operatingName,
        regNumber: org?.reg_number || ORG_INFO.regNumber,
      },
      programs: rows,
    });
    return;
  }

  const header = [
    'Code',
    'Title',
    'Primary SDG',
    'Sector',
    'AI Innovation',
    'Division',
    'Status',
    'Public',
    'Planned Budget (PHP)',
    'Planned Target',
    'Reported Value',
    'Verified Value',
  ];
  const lines = [
    `"${String(org?.legal_name || ORG_INFO.legalName)} (Reg. ${String(org?.reg_number || ORG_INFO.regNumber)}) — SDG Planned vs Reported vs Verified Export"`,
    header.join(','),
    ...rows.map((r) =>
      [
        r.program_code,
        r.title,
        `SDG-${String(r.primary_sdg).padStart(2, '0')}`,
        r.sector_category,
        r.is_ai_innovation ? 'Yes' : 'No',
        r.division,
        r.status,
        r.is_public ? 'Published' : 'Internal/Pending',
        r.estimated_budget_php,
        r.planned_target,
        r.reported_value,
        r.verified_value,
      ]
        .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(','),
    ),
  ];

  res.setHeader('Content-Type', format === 'excel' ? 'application/vnd.ms-excel; charset=utf-8' : 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="gothg-sdg-impact-report.${format === 'excel' ? 'xls' : 'csv'}"`);
  res.send(lines.join('\n'));
});

// Explicit Super-Admin-only helper to initialize clean operational templates for staging evaluation
apiRouter.post('/admin/seed-starter-programs', requirePermission('settings.manage'), (req: AuthRequest, res) => {
  const existingPrograms = (
    db.prepare('SELECT COUNT(*) AS cnt FROM programs WHERE deleted_at IS NULL AND is_template = 0').get() as { cnt: number }
  ).cnt;
  if (existingPrograms > 0) {
    res.status(409).json({ error: 'Operational programs already exist in the database.' });
    return;
  }

  const starterPrograms = [
    ['PRG-01-001', 'Sunday Worship & Midweek Discipleship Fellowship', 1, 'Weekly sanctuary worship, scripture teaching, and small-group pastoral care.', 'Strengthen spiritual formation and family fellowship.', 'Congregation & Families', 25000, 'General Stewardship', 'Active'],
    ['PRG-02-001', 'Holy Garden Livelihood & Relief Outreach', 2, 'Coordinated food security assistance and community micro-enterprise orientation.', 'Support vulnerable households with dignity and transparent intake.', 'Local Community Households', 45000, 'Outreach Allocation', 'Active'],
    ['PRG-03-001', 'Youth Digital & Responsible AI Literacy Track', 3, 'Practical training in digital productivity, ethical AI, and servant leadership.', 'Equip youth and volunteers with career-ready digital skills.', 'Youth & Adult Learners', 30000, 'Education Fund', 'Active'],
    ['PRG-04-001', 'Senior Wellness & Family Care Circle', 4, 'Non-medical elder companionship, nutrition education, and family guidance referrals.', 'Promote dignity and holistic care for seniors and families.', 'Senior Citizens & Caregivers', 20000, 'Social Care Fund', 'Active'],
    ['PRG-05-001', 'Community Stories & Gospel Broadcast Initiative', 5, 'Approved testimonies, Sunday sermon archives, and community impact bulletins.', 'Share verified impact stories with transparency and accuracy.', 'General Public & Members', 15000, 'Media Stewardship', 'Active'],
    ['PRG-06-001', 'Urban Garden & Disaster Readiness Project', 6, 'Community composting, urban vegetable beds, and neighborhood emergency preparedness kits.', 'Build ecological stewardship and community resilience.', 'Neighborhood Chapters', 35000, 'Sustainability Reserve', 'Active'],
  ];

  const insertProg = db.prepare(`
    INSERT INTO programs (
      program_code, title, division_id, description, objectives, target_beneficiaries,
      coordinator_user_id, coordinator_name, budget_php, funding_source, status, approved_by, approved_at, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), ?)
  `);
  for (const p of starterPrograms) {
    insertProg.run(p[0], p[1], p[2], p[3], p[4], p[5], req.authUser!.id, req.authUser!.fullName, p[6], p[7], p[8], req.authUser!.id, req.authUser!.id);
  }

  db.prepare(`
    INSERT INTO ministries (name, schedule, location, leader_name, description)
    VALUES
      ('Sunday Morning Worship Gathering', 'Sundays · 9:00 AM – 11:00 AM', 'Main Sanctuary Hall', 'Ministry Team', 'Weekly Gospel preaching, choir worship, and communion fellowship.'),
      ('Midweek Bible Study & Prayer Watch', 'Wednesdays · 6:30 PM – 8:00 PM', 'Fellowship Room B', 'Discipleship Ministry', 'Structured scripture study and intercessory prayer.')
  `).run();

  db.prepare(`
    INSERT INTO courses (course_code, title, category, instructor_name, schedule, description)
    VALUES
      ('CRS-101', 'Foundations of Christian Leadership & Stewardship', 'Christian Education', 'Ministry Faculty', 'Saturdays · 10:00 AM', 'Biblical principles of servant leadership, ethics, and community stewardship.'),
      ('CRS-204', 'Digital Literacy & Responsible AI for Community Builders', 'AI & Digital Skills', 'Education Coordinator', 'Thursdays · 6:00 PM', 'Hands-on training in safe digital tools, data privacy (RA 10173), and human-centered AI.')
  `).run();

  db.prepare(`
    INSERT INTO events (title, division_id, event_date, start_time, location, description, capacity, created_by)
    VALUES
      ('Community Care & Wellness Orientation', 4, date('now', '+14 days'), '09:00', 'Community Center Courtyard', 'Family support briefing, elder wellness check-in, and volunteer orientation.', 120, ?),
      ('Holy Garden Sustainability & Seed Sharing Day', 6, date('now', '+21 days'), '08:30', 'Grace Community Garden Plot', 'Hands-on urban agriculture workshop and neighborhood disaster readiness briefing.', 80, ?)
  `).run(req.authUser!.id, req.authUser!.id);

  db.prepare(`
    INSERT INTO donation_campaigns (title, division_id, category, goal_amount_php, is_restricted, description)
    VALUES
      ('General Ministry & Community Stewardship Fund', 1, 'General Fund', 250000, 0, 'Supports worship ministry, facility operations, and core community programs.'),
      ('Scholarship & Digital Literacy Equipment Drive', 3, 'Education Restricted', 150000, 1, 'Restricted fund dedicated solely to student scholarships and learning materials.')
  `).run();

  db.prepare(`
    INSERT INTO announcements (title, body, division_id, is_public, status, created_by, approved_by, published_at)
    VALUES
      ('Grace of the Holy Garden Digital Ecosystem Staging Launch', 'Welcome to our unified platform connecting worship, community outreach, education, wellness, media, sustainability, and responsible governance.', 5, 1, 'Published', ?, ?, datetime('now'))
  `).run(req.authUser!.id, req.authUser!.id);

  logAuditEvent({
    actorUserId: req.authUser!.id,
    actorEmail: req.authUser!.email,
    action: 'STARTER_PROGRAMS_INITIALIZED',
    targetType: 'system',
    approvalStatus: 'Authorized',
    ipAddress: req.ip,
  });

  res.status(201).json({ ok: true, message: 'Starter operational programs, courses, events, and campaigns initialized.' });
});
