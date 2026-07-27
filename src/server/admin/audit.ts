/**
 * @file 管理员操作审计日志
 *
 * 提供审计日志的写入、查询与删除接口。
 *
 * 设计：
 *   - logAdminAction 被其他服务（events / forum / password-reset / users 等）复用，
 *     保证审计格式统一
 *   - deleteAdminAction / deleteAdminActionsBefore 仅 root 可调用（路由层守卫）
 *   - 删除操作本身也会记录一条 action='delete_log' 的审计日志（自我审计）
 *
 * 拆分自 src/server/admin.ts。
 */
import crypto from 'node:crypto';
import { getDb } from '../db';

/** 管理员操作审计记录 */
export interface AdminAction {
  id: string;
  adminId: string | null;
  adminEmail: string | null;
  adminDisplayName: string | null;
  action: string;
  targetUserId: string | null;
  targetEmail: string | null;
  targetDisplayName: string | null;
  details: string | null;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
}

/** 审计上下文 — 路由层传入，补充 IP 和 User-Agent 到审计日志 */
export interface AuditContext {
  ip?: string | null;
  userAgent?: string | null;
}

/**
 * 记录管理员操作审计日志
 *
 * 导出供其他服务（如 password-reset）复用，确保审计格式统一。
 *
 * @param ip - 操作者客户端 IP（从请求头提取）
 * @param userAgent - 操作者客户端 User-Agent
 */
export function logAdminAction(
  adminId: string,
  action: string,
  targetUserId: string | null,
  details?: Record<string, unknown> | null,
  ip?: string | null,
  userAgent?: string | null,
): void {
  const db = getDb();
  const id = crypto.randomUUID();
  const detailsStr = details ? JSON.stringify(details) : null;
  db.prepare(
    'INSERT INTO admin_actions (id, admin_id, action, target_user_id, details, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(id, adminId, action, targetUserId, detailsStr, ip ?? null, userAgent ?? null);
}

/**
 * 查询管理员操作审计日志
 *
 * @param adminId  按操作者过滤（可选）
 * @param limit    返回条数（上限 200）
 * @param action   按 action 类型过滤（可选，如 'disable_user'）
 */
export function listAdminActions(
  adminId?: string,
  limit = 50,
  action?: string,
): AdminAction[] {
  const db = getDb();
  const safeLimit = Math.min(Math.max(1, limit), 200);

  const conditions: string[] = [];
  const args: unknown[] = [];
  if (adminId) {
    conditions.push('aa.admin_id = ?');
    args.push(adminId);
  }
  if (action) {
    conditions.push('aa.action = ?');
    args.push(action);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = db
    .prepare(
      `SELECT
        aa.id,
        aa.admin_id AS adminId,
        ua.email AS adminEmail,
        ua.display_name AS adminDisplayName,
        aa.action,
        aa.target_user_id AS targetUserId,
        ut.email AS targetEmail,
        ut.display_name AS targetDisplayName,
        aa.details,
        aa.ip,
        aa.user_agent AS userAgent,
        aa.created_at AS createdAt
      FROM admin_actions aa
      LEFT JOIN users ua ON aa.admin_id = ua.id
      LEFT JOIN users ut ON aa.target_user_id = ut.id
      ${where}
      ORDER BY aa.created_at DESC
      LIMIT ?`,
    )
    .all(...args, safeLimit) as AdminAction[];

  return rows;
}

/**
 * 删除单条审计日志 — 仅 root 可调用
 *
 * 删除操作本身也会记录一条 action='delete_log' 的审计日志（自我审计）。
 *
 * 校验失败抛 Error('NOT_FOUND')
 */
export function deleteAdminAction(adminId: string, actionId: string, auditCtx?: AuditContext): void {
  const db = getDb();
  const target = db.prepare('SELECT id, action, target_user_id, details FROM admin_actions WHERE id = ?').get(actionId) as
    | { id: string; action: string; target_user_id: string | null; details: string | null }
    | undefined;
  if (!target) {
    const err = new Error('日志不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  db.prepare('DELETE FROM admin_actions WHERE id = ?').run(actionId);

  // 自我审计：记录删除日志的行为
  logAdminAction(adminId, 'delete_log', null, {
    deletedActionId: actionId,
    deletedAction: target.action,
  }, auditCtx?.ip, auditCtx?.userAgent);
}

/**
 * 批量删除早于指定时间的审计日志 — 仅 root 可调用
 *
 * @param before ISO 格式时间字符串，删除 created_at < before 的记录
 * @returns 删除的记录数
 *
 * 删除操作本身也会记录一条 action='delete_log' 的审计日志（自我审计）。
 */
export function deleteAdminActionsBefore(adminId: string, before: string, auditCtx?: AuditContext): number {
  const db = getDb();
  const result = db.prepare('DELETE FROM admin_actions WHERE created_at < ?').run(before);
  const count = result.changes;

  // 自我审计：记录批量删除的行为
  logAdminAction(adminId, 'delete_log', null, {
    before,
    deletedCount: count,
  }, auditCtx?.ip, auditCtx?.userAgent);

  return count;
}
