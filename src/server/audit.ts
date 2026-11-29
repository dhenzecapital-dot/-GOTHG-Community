import { db } from './db.ts';

export interface AuditInput {
  actorUserId?: number | null;
  actorEmail?: string | null;
  action: string;
  targetType: string;
  targetId?: string | number | null;
  approvalStatus?: string | null;
  evidence?: Record<string, unknown> | null;
  ipAddress?: string | null;
}

export function logAuditEvent(input: AuditInput): void {
  try {
    db.prepare(`
      INSERT INTO audit_logs (
        actor_user_id, actor_email, action, target_type, target_id,
        approval_status, evidence_json, ip_address
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      input.actorUserId ?? null,
      input.actorEmail ?? null,
      input.action,
      input.targetType,
      input.targetId !== undefined && input.targetId !== null ? String(input.targetId) : null,
      input.approvalStatus ?? null,
      input.evidence ? JSON.stringify(input.evidence) : null,
      input.ipAddress ?? null,
    );
  } catch (err) {
    console.error('Audit logging error:', err);
  }
}

export function createNotification(
  userId: number,
  title: string,
  message: string,
  channel: 'in_app' | 'email' = 'in_app',
): void {
  try {
    const emailConfigured = Boolean(process.env.EMAIL_PROVIDER_API_KEY);
    const deliveryStatus =
      channel === 'email'
        ? emailConfigured
          ? 'Queued for Provider'
          : 'Not Sent (Email Provider Not Configured)'
        : 'Delivered';

    db.prepare(`
      INSERT INTO notifications (user_id, title, message, channel, delivery_status)
      VALUES (?, ?, ?, ?, ?)
    `).run(userId, title, message, channel, deliveryStatus);
  } catch (err) {
    console.error('Notification creation error:', err);
  }
}
