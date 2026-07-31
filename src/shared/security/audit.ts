/**
 * @file src/shared/audit.ts — 审计日志基础设施
 *
 * logAdminAction 是全局基础设施能力，被 events / forum / auth / join / tools / admin
 * 等模块复用。下沉到 shared/ 层以消除跨模块耦合。
 *
 * 查询/删除函数（listAdminActions / deleteAdminAction）仍留在 modules/admin/server/audit.ts，
 * 因为它们是 admin 管理面板专属功能。
 */

import crypto from 'node:crypto';
import { getDb } from '@/shared/db';
import { maskSensitiveFields } from '@/shared/utils/mask';

/** 审计上下文 — 路由层传入，补充 IP 和 User-Agent 到审计日志 */
export interface AuditContext {
  ip?: string | null;
  userAgent?: string | null;
}

/**
 * 记录管理员操作审计日志
 *
 * 导出供所有业务服务复用，确保审计格式统一。
 * details 中的敏感字段（email/phone/name/studentId/qq）会自动脱敏后存储。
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
  const maskedDetails = details ? maskSensitiveFields(details) : null;
  const detailsStr = maskedDetails ? JSON.stringify(maskedDetails) : null;
  db.prepare(
    'INSERT INTO admin_actions (id, admin_id, action, target_user_id, details, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)',
  ).run(id, adminId, action, targetUserId, detailsStr, ip ?? null, userAgent ?? null);
}
