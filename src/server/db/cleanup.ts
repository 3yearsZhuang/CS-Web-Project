/**
 * @file 清理过期数据
 *
 * 清理过期的验证码与超时的密码重置申请。
 *
 * 拆分自 src/server/db.ts 中的 cleanupExpiredData。
 */
import type { Database as DB } from 'better-sqlite3';

/**
 * 清理过期的验证码与超时的密码重置申请
 *
 * - verification_codes：删除已过期记录（无论 used 与否）
 * - password_reset_requests：将超过 24 小时的 pending 申请标记为 rejected（防 DB 膨胀）
 *
 * 建议在相关入口（generateCode / verifyCode / createResetRequest / listResetRequests）调用。
 */
export function cleanupExpiredData(db: DB): void {
  // 清理过期验证码
  db.prepare("DELETE FROM verification_codes WHERE expires_at < datetime('now')").run();
  // 超时未处理的 pending 重置申请自动标记为 expired（用 rejected + admin_note 标识）
  db.prepare(
    `UPDATE password_reset_requests
     SET status = 'rejected', admin_note = COALESCE(admin_note, '系统自动过期（超过 24 小时未处理）'),
         resolved_at = datetime('now')
     WHERE status = 'pending' AND created_at < datetime('now', '-24 hours')`,
  ).run();
}
