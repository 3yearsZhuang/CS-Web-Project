/**
 * @file 登录历史记录
 *
 * 拆分自 identity.ts。成功与失败登录均记录，用于会话管理页面展示与
 * 安全监控（暴力破解检测、邮箱扫描攻击检测）。
 *
 * 设计：
 *   - 用户存在但密码错误/账号禁用：记录真实 user_id + attempted_email
 *   - 用户不存在：user_id 为 null，仅记录 attempted_email（用于检测邮箱扫描攻击）
 *   - 时序抗性：本函数在 authenticateUser 返回后调用，不影响其内部 dummy scrypt
 *     均衡逻辑。失败记录的 DB 写入发生在认证判定之后，不引入可观测的时序差异。
 */

import crypto from 'node:crypto';
import { getDb } from '@/shared/db';
import type { LoginHistoryEntry } from '../types';

// 向本文件消费方 re-export，保持 './login-history' 引用便利
export type { LoginHistoryEntry };

/**
 * 记录登录历史
 *
 * 成功与失败登录均记录，用于会话管理页面展示与安全监控（暴力破解检测）。
 *
 * 失败登录场景：
 *   - 用户存在但密码错误/账号禁用：记录真实 user_id + attempted_email
 *   - 用户不存在：user_id 为 null，仅记录 attempted_email（用于检测邮箱扫描攻击）
 *
 * 时序抗性：本函数在 authenticateUser 返回后调用，不影响其内部 dummy scrypt
 * 均衡逻辑。失败记录的 DB 写入发生在认证判定之后，不引入可观测的时序差异。
 *
 * @param userId - 用户 ID（失败且用户不存在时传 null/undefined）
 * @param ip - 客户端 IP
 * @param userAgent - 客户端 User-Agent
 * @param success - 是否登录成功
 * @param attemptedEmail - 尝试登录的邮箱（失败时记录，用于安全监控）
 */
export function recordLoginHistory(
  userId: string | null,
  ip?: string,
  userAgent?: string,
  success = true,
  attemptedEmail?: string,
): void {
  const db = getDb();
  const id = crypto.randomBytes(16).toString('hex');
  db.prepare(
    'INSERT INTO login_history (id, user_id, ip, user_agent, success, attempted_email) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(id, userId ?? null, ip ?? null, userAgent ?? null, success ? 1 : 0, attemptedEmail ?? null);
}

/**
 * 获取用户的最近登录历史
 */
export function getLoginHistory(userId: string, limit = 20): LoginHistoryEntry[] {
  const db = getDb();
  const rows = db.prepare(
    'SELECT * FROM login_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
  ).all(userId, limit) as Array<{
    id: string;
    user_id: string;
    ip: string | null;
    user_agent: string | null;
    success: number;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    ip: r.ip,
    userAgent: r.user_agent,
    success: r.success === 1,
    createdAt: r.created_at,
  }));
}
