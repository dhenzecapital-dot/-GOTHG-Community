import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { db, toPlain, toPlainList } from './db.ts';
import { logAuditEvent } from './audit.ts';

const SESSION_TTL_HOURS = 24;
const SESSION_COOKIE_NAME = 'gothg_session';
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

export function getAuthSecret(): string {
  return process.env.AUTH_SECRET || EPHEMERAL_FALLBACK_SECRET;
}

export function hashPassword(password: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifyPassword(password: string, storedHash: string, storedSalt: string): boolean {
  const derived = crypto.scryptSync(password, storedSalt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export interface AuthenticatedUser {
  id: number;
  email: string;
  fullName: string;
  emailVerified: boolean;
  mfaEnabled: boolean;
  roles: string[];
  permissions: string[];
  sessionId: number;
}

export interface AuthRequest extends Request {
  authUser?: AuthenticatedUser;
}

export function getUserRolesAndPermissions(userId: number): { roles: string[]; permissions: string[] } {
  const roleRows = toPlainList(
    db
      .prepare(`
        SELECT r.slug
        FROM user_roles ur
        JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = ?
        ORDER BY r.rank DESC
      `)
      .all(userId) as Array<{ slug: string }>,
  );
  const permRows = toPlainList(
    db
      .prepare(`
        SELECT DISTINCT p.key
        FROM user_roles ur
        JOIN role_permissions rp ON rp.role_id = ur.role_id
        JOIN permissions p ON p.id = rp.permission_id
        WHERE ur.user_id = ?
      `)
      .all(userId) as Array<{ key: string }>,
  );
  return {
    roles: roleRows.map((r) => r.slug),
    permissions: permRows.map((p) => p.key),
  };
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const cookies = cookieHeader.split(';').map((c) => c.trim());
    for (const cookie of cookies) {
      const idx = cookie.indexOf('=');
      if (idx > 0 && cookie.slice(0, idx) === SESSION_COOKIE_NAME) {
        return decodeURIComponent(cookie.slice(idx + 1));
      }
    }
  }
  return null;
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/',
    maxAge: SESSION_TTL_HOURS * 60 * 60 * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
}

export function createSessionForUser(userId: number, req: Request): { token: string; sessionId: number; expiresAt: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000).toISOString();
  const userAgent = String(req.headers['user-agent'] || '').slice(0, 255);
  const ipAddress = String(req.ip || req.socket.remoteAddress || '').slice(0, 64);

  const info = db
    .prepare(`
      INSERT INTO sessions (user_id, token_hash, user_agent, ip_address, expires_at)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(userId, tokenHash, userAgent, ipAddress, expiresAt);

  return { token, sessionId: Number(info.lastInsertRowid), expiresAt };
}

export function resolveSessionUser(req: Request): AuthenticatedUser | null {
  const rawToken = extractToken(req);
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const sessionRow = db
    .prepare(`
      SELECT s.id AS session_id, s.user_id, s.expires_at, s.revoked_at,
             u.email, u.full_name, u.email_verified, u.mfa_enabled, u.status, u.deleted_at
      FROM sessions s
      JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as
    | {
        session_id: number;
        user_id: number;
        expires_at: string;
        revoked_at: string | null;
        email: string;
        full_name: string;
        email_verified: number;
        mfa_enabled: number;
        status: string;
        deleted_at: string | null;
      }
    | undefined;

  if (!sessionRow) return null;
  if (sessionRow.revoked_at || sessionRow.deleted_at || sessionRow.status !== 'Active') return null;
  if (new Date(sessionRow.expires_at).getTime() < Date.now()) return null;

  const { roles, permissions } = getUserRolesAndPermissions(sessionRow.user_id);

  return {
    id: sessionRow.user_id,
    email: sessionRow.email,
    fullName: sessionRow.full_name,
    emailVerified: Boolean(sessionRow.email_verified),
    mfaEnabled: Boolean(sessionRow.mfa_enabled),
    roles,
    permissions,
    sessionId: sessionRow.session_id,
  };
}

export function attachAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const user = resolveSessionUser(req);
  if (user) {
    req.authUser = user;
  }
  next();
}

export function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const user = req.authUser || resolveSessionUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.authUser = user;
  next();
}

export function requirePermission(permissionKey: string) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const user = req.authUser || resolveSessionUser(req);
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    req.authUser = user;
    if (user.roles.includes('super_administrator') || user.permissions.includes(permissionKey)) {
      next();
      return;
    }
    logAuditEvent({
      actorUserId: user.id,
      actorEmail: user.email,
      action: 'ACCESS_DENIED',
      targetType: 'permission',
      targetId: permissionKey,
      approvalStatus: 'Blocked',
      ipAddress: req.ip,
    });
    res.status(403).json({ error: `Forbidden: Missing required permission (${permissionKey}).` });
  };
}

export function isSuperAdminClaimed(): boolean {
  const row = db
    .prepare(`
      SELECT COUNT(*) AS cnt
      FROM user_roles ur
      JOIN roles r ON r.id = ur.role_id
      JOIN users u ON u.id = ur.user_id
      WHERE r.slug = 'super_administrator' AND u.deleted_at IS NULL
    `)
    .get() as { cnt: number };
  return row.cnt > 0;
}

export function assignRoleToUser(userId: number, roleSlug: string, assignedBy?: number | null): void {
  const roleRow = toPlain(
    db.prepare('SELECT id FROM roles WHERE slug = ?').get(roleSlug) as { id: number } | undefined,
  );
  if (!roleRow) {
    throw new Error(`Unknown role: ${roleSlug}`);
  }
  db.prepare(`
    INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_by)
    VALUES (?, ?, ?)
  `).run(userId, roleRow.id, assignedBy ?? null);
}
