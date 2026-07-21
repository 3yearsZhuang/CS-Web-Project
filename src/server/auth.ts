/**
 * @file SQLite 认证工具
 *
 * 基于 better-sqlite3 + Node.js 内置 crypto 实现邮箱/密码认证。
 *
 * 密码哈希：scryptSync + 随机 16 字节 salt，格式 `salt:hash`（均为 hex）
 * Session：随机 UUID token，7 天有效期，存入 sessions 表
 *
 * 时序抗性：authenticateUser 在用户不存在时执行一次 dummy scryptSync，
 * 均衡"用户不存在"与"密码错误"两条路径的响应时序，防止邮箱枚举。
 */
import crypto from 'node:crypto';
import { getDb } from './db';

/** Session 有效期（毫秒）— 7 天 */
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** scrypt 参数 */
const SCRYPT_KEYLEN = 64;
const SCRYPT_SALT_LEN = 16;

/**
 * 预生成的 dummy hash，用于用户不存在时执行一次等价 scryptSync，
 * 均衡响应时序防止邮箱枚举攻击。
 *
 * 在模块加载时一次性生成，避免运行时分支差异。
 */
const DUMMY_PASSWORD_HASH = (function () {
  const salt = crypto.randomBytes(SCRYPT_SALT_LEN);
  const hash = crypto.scryptSync('dummy-password-do-not-use', salt, SCRYPT_KEYLEN);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
})();

/** 公开用户对象（不含 password_hash） */
export interface SafeUser {
  id: string;
  email: string;
  displayName: string | null;
  bio: string | null;
  avatarUrl: string | null;
  avatarType: string; // 'initial' | 'preset' | 'uploaded'
  githubUrl: string | null;
  websiteUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Session 关联用户信息 */
export interface SessionData {
  session: {
    id: string;
    userId: string;
    expiresAt: string;
    createdAt: string;
  };
  user: SafeUser;
}

/** 数据库 users 行结构 */
export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  avatar_type: string | null;
  github_url: string | null;
  website_url: string | null;
  created_at: string;
  updated_at: string;
}

/** 数据库 sessions 行结构 */
interface SessionRow {
  id: string;
  user_id: string;
  expires_at: string;
  created_at: string;
}

/**
 * 密码哈希 — scryptSync + 随机 salt
 *
 * @returns `saltHex:hashHex` 格式字符串
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(SCRYPT_SALT_LEN);
  const hash = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

/**
 * 验证密码是否匹配哈希
 */
export function verifyPassword(password: string, stored: string): boolean {
  const [saltHex, hashHex] = stored.split(':');
  if (!saltHex || !hashHex) return false;
  try {
    const salt = Buffer.from(saltHex, 'hex');
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/** 将数据库行转换为安全用户对象（剔除 password_hash） */
export function toSafeUser(row: UserRow): SafeUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name ?? null,
    bio: row.bio ?? null,
    avatarUrl: row.avatar_url ?? null,
    avatarType: row.avatar_type ?? 'initial',
    githubUrl: row.github_url ?? null,
    websiteUrl: row.website_url ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * 创建新用户
 *
 * @throws 邮箱已存在时抛出 Error('EMAIL_EXISTS')
 */
export function createUser(email: string, password: string): SafeUser {
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) {
    throw new Error('EMAIL_EXISTS');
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
 * @returns 用户对象（密码正确时）或 null（用户不存在或密码错误）
 */
export function authenticateUser(email: string, password: string): SafeUser | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as
    | UserRow
    | undefined;
  if (!row) {
    // 执行一次 dummy 验证以均衡时序；忽略结果
    verifyPassword(password, DUMMY_PASSWORD_HASH);
    return null;
  }
  if (!verifyPassword(password, row.password_hash)) return null;
  return toSafeUser(row);
}

/**
 * 创建 session，返回 token（即 session id）
 */
export function createSession(userId: string): string {
  const db = getDb();
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  db.prepare(
    'INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)',
  ).run(sessionId, userId, expiresAt);
  return sessionId;
}

/**
 * 获取 session（含关联用户）
 *
 * 过期或不存在时返回 null。过期 session 会被自动删除。
 */
export function getSession(token: string): SessionData | null {
  const db = getDb();
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(token) as
    | SessionRow
    | undefined;
  if (!session) return null;

  // 过期检查
  if (new Date(session.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(token);
    return null;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id) as
    | UserRow
    | undefined;
  if (!userRow) return null;

  return {
    session: {
      id: session.id,
      userId: session.user_id,
      expiresAt: session.expires_at,
      createdAt: session.created_at,
    },
    user: toSafeUser(userRow),
  };
}

/**
 * 删除 session（登出）
 */
export function deleteSession(token: string): void {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE id = ?').run(token);
}
