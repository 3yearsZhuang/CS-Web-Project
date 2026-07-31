/**
 * @file 身份认证核心 — 用户创建与凭据校验
 *
 * 拆分后仅保留核心身份操作（createUser / authenticateUser），其余职责已迁移：
 *   - 密码哈希原语 + 历史复用检测 → ./password（哈希原语下沉至 @/shared/security/password）
 *   - Session / 2FA 预认证 token   → ./session
 *   - 登录历史                      → ./login-history
 *   - 用户类型 / toSafeUser / isAdminRole → ./user-types（下沉至 @/shared/types）
 *
 * 本文件 re-export 各子模块的公开 API，保持 '@/modules/auth/server/identity'
 * 导入路径向后兼容（内部模块逐步迁移至直接 import 子文件）。
 *
 * 时序抗性：authenticateUser 在用户不存在时执行一次 dummy scryptSync，
 * 均衡"用户不存在"与"密码错误"两条路径的响应时序，防止邮箱枚举。
 */
import crypto from 'node:crypto';
import { AppError } from '@/shared/app-error';
import { getDb } from '@/shared/db';
import { type SafeUser, type UserRow, toSafeUser } from '@/shared/types';
import { hashPassword, verifyPassword, DUMMY_PASSWORD_HASH } from './password';

// ============= 向后兼容 re-export =============
// 各子模块的公开 API 通过本文件 re-export，保持旧的
// `import { xxx } from '@/modules/auth/server/identity'` 引用可用。
export {
  hashPassword,
  verifyPassword,
  isPasswordInHistory,
  recordPasswordHistory,
  DUMMY_PASSWORD_HASH,
} from './password';
export {
  createSession,
  getSession,
  deleteSession,
  deleteSessionById,
  listUserSessions,
  create2FAToken,
  verify2FAToken,
} from './session';
export {
  recordLoginHistory,
  getLoginHistory,
  type LoginHistoryEntry,
} from './login-history';
export { type SafeUser, type UserRow, toSafeUser, isAdminRole } from './user-types';

/**
 * 创建新用户 — 邮箱已存在时抛 Error('EMAIL_EXISTS')
 */
export function createUser(email: string, password: string): SafeUser {
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) {
    throw new AppError('EMAIL_EXISTS', 'EMAIL_EXISTS');
  }

  const id = crypto.randomUUID();
  const passwordHash = hashPassword(password);

  db.prepare(
    'INSERT INTO users (id, email, password_hash) VALUES (?, ?, ?)',
  ).run(id, email.toLowerCase(), passwordHash);

  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow;
  return toSafeUser(row);
}

/**
 * 验证用户凭据
 *
 * 时序抗性：用户不存在时执行一次 dummy scryptSync，使"用户不存在"与
 * "密码错误"两条路径的响应时序接近，防止邮箱枚举攻击。
 *
 * 安全：被管理员禁用（is_active=0）的账号无法登录，但响应与密码错误一致，
 * 防止通过响应差异枚举禁用账号。
 *
 * 返回用户对象（密码正确且账号启用时）或 null（用户不存在/密码错误/账号禁用）。
 */
export function authenticateUser(email: string, password: string): SafeUser | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as
    | UserRow
    | undefined;
  if (!row) {
    verifyPassword(password, DUMMY_PASSWORD_HASH);
    return null;
  }
  if (!verifyPassword(password, row.password_hash)) return null;
  if (row.is_active === 0) return null;
  return toSafeUser(row);
}

/**
 * 判断邮箱是否已被注册
 *
 * 用于注册前置检查（如 send-code 在发送验证码前确认邮箱未被占用）。
 * 邮箱统一转小写后查询。
 *
 * @returns true 表示该邮箱已存在用户记录
 */
export function isEmailRegistered(email: string): boolean {
  const db = getDb();
  const row = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(email.toLowerCase());
  return row !== undefined;
}
