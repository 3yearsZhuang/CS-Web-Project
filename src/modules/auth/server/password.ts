/**
 * @file 密码生命周期管理 — 哈希原语 + 历史密码复用检测
 *
 * 拆分自 identity.ts。纯哈希原语（hashPassword / verifyPassword）已下沉至
 * @/shared/security/password，本文件 re-export 保持模块内引用便利，并承载
 * 依赖 DB 的密码历史管理（isPasswordInHistory / recordPasswordHistory）。
 *
 * 设计：
 *   - 哈希算法见 @/shared/security/password（scrypt + 随机 salt）
 *   - 历史密码复用检测：检查新密码是否与最近 N 次历史密码重复
 *   - N 由 PASSWORD_HISTORY_LIMIT 控制，设为 0 则禁用检测
 */

import crypto from 'node:crypto';
import { getDb } from '@/shared/db';
import { PASSWORD_HISTORY_LIMIT } from '@/shared/config/auth-constants';
import {
  hashPassword,
  verifyPassword,
  SCRYPT_KEYLEN,
  SCRYPT_SALT_LEN,
} from '@/shared/security/password';

// 向模块内 re-export，保持 './password' 引用便利
export { hashPassword, verifyPassword, SCRYPT_KEYLEN, SCRYPT_SALT_LEN };

/**
 * 预生成的 dummy hash，用于用户不存在时执行一次等价 scryptSync，
 * 均衡响应时序防止邮箱枚举攻击。
 *
 * 在模块加载时一次性生成，避免运行时分支差异。
 */
export const DUMMY_PASSWORD_HASH = (function () {
  const salt = crypto.randomBytes(SCRYPT_SALT_LEN);
  const hash = crypto.scryptSync('dummy-password-do-not-use', salt, SCRYPT_KEYLEN);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
})();

/**
 * 历史密码复用检测
 *
 * 检查新密码是否与用户最近 N 次历史密码中的任意一个相同。
 * N 由 PASSWORD_HISTORY_LIMIT 控制，设为 0 则禁用检测。
 *
 * @returns 如果新密码与历史密码重复则返回 true
 */
export function isPasswordInHistory(userId: string, newPassword: string): boolean {
  if (PASSWORD_HISTORY_LIMIT <= 0) return false;
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT password_hash FROM password_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
    )
    .all(userId, PASSWORD_HISTORY_LIMIT) as { password_hash: string }[];

  return rows.some((row) => verifyPassword(newPassword, row.password_hash));
}

/**
 * 记录密码到历史表
 *
 * 在密码变更成功后调用，将旧密码哈希存入 password_history。
 * 超出保留上限的历史记录自动清理。
 */
export function recordPasswordHistory(userId: string, passwordHash: string): void {
  if (PASSWORD_HISTORY_LIMIT <= 0) return;
  const db = getDb();
  const id = crypto.randomUUID();
  db.prepare(
    'INSERT INTO password_history (id, user_id, password_hash) VALUES (?, ?, ?)',
  ).run(id, userId, passwordHash);

  // 清理超出保留上限 2 倍的旧记录，避免表无限膨胀
  const keepCount = PASSWORD_HISTORY_LIMIT * 2;
  db.prepare(
    `DELETE FROM password_history
     WHERE user_id = ?
       AND id NOT IN (
         SELECT id FROM password_history
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT ?
       )`,
  ).run(userId, userId, keepCount);
}
