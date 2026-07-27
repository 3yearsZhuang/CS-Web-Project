/**
 * @file 身份认证核心 — 密码哈希、用户类型、Session 管理
 *
 * 基于 better-sqlite3 + Node.js 内置 crypto 实现邮箱/密码认证。
 *
 * 密码哈希：scryptSync + 随机 16 字节 salt，格式 `salt:hash`（均为 hex）
 * Session：
 *   - 原始 token = crypto.randomBytes(32).hex()（256 bit 熵）
 *   - DB 中存储 token 的 HMAC-SHA256 签名值（使用 AUTH_SESSION_SECRET）
 *   - Cookie 中存储原始 token；验证时对原始 token 求 HMAC 后查库
 *   - 数据库泄露时无法直接复用 HMAC 值登录
 *
 * 时序抗性：authenticateUser 在用户不存在时执行一次 dummy scryptSync，
 * 均衡"用户不存在"与"密码错误"两条路径的响应时序，防止邮箱枚举。
 */
import crypto from 'node:crypto';
import { getDb } from '../db';

/** Session 有效期（毫秒）— 7 天 */
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** 2FA 预认证 token 有效期（毫秒）— 5 分钟 */
const TWO_FACTOR_TOKEN_TTL_MS = 5 * 60 * 1000;

/** scrypt 参数 */
const SCRYPT_KEYLEN = 64;
const SCRYPT_SALT_LEN = 16;

/**
 * Session 签名密钥（HMAC-SHA256）
 *
 * 来源优先级：
 *   1. process.env.AUTH_SESSION_SECRET（生产环境必须设置）
 *   2. 开发环境回退：进程级随机密钥，缓存于 globalThis
 *      （解决 Next.js dev mode 重新加载模块导致密钥不一致的问题）
 *
 * 安全：生产环境必须通过环境变量提供稳定的随机密钥（≥ 32 字节）。
 */
const SESSION_SECRET = process.env.AUTH_SESSION_SECRET || (() => {
  const key = '__FZTBU_SESSION_SECRET__';
  const g = globalThis as Record<string, unknown>;
  if (typeof g[key] === 'string') return g[key] as string;
  const secret = crypto.randomBytes(32).toString('hex');
  g[key] = secret;
  return secret;
})();

if (!process.env.AUTH_SESSION_SECRET && process.env.NODE_ENV === 'production') {
  console.warn(
    '[Auth] 警告：AUTH_SESSION_SECRET 未设置，生产环境将使用进程级随机密钥，' +
      '重启后所有 session 失效。请通过环境变量设置稳定的随机密钥。',
  );
}

/**
 * 使用 HMAC-SHA256 对 session token 签名
 *
 * 数据库仅存储 HMAC 值，即使数据库泄露攻击者也无法直接复用 token 登录。
 */
function hashSessionToken(token: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex');
}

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

/** 用户角色 */
export type UserRole = 'user' | 'admin' | 'root';

/** 所有管理员角色（含细粒度角色） */
export type AdminRole = 'admin' | 'root' | 'content_moderator' | 'exam_admin' | 'task_publisher';

/** 判断角色是否为管理员或管理员等价角色 */
export function isAdminRole(role: string): boolean {
  return role === 'admin' || role === 'root' || role === 'content_moderator' || role === 'exam_admin' || role === 'task_publisher';
}

/** 判断角色是否具有指定模块的管理权限 */
export function hasModulePermission(role: string, module: 'content' | 'exam' | 'task'): boolean {
  if (role === 'admin' || role === 'root') return true;
  if (module === 'content' && role === 'content_moderator') return true;
  if (module === 'exam' && role === 'exam_admin') return true;
  if (module === 'task' && role === 'task_publisher') return true;
  return false;
}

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
  techTags: string[];
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Session 关联用户信息 */
export interface SessionData {
  session: {
    id: string;
    userId: string;
    expiresAt: string;
    ip: string | null;
    userAgent: string | null;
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
  tech_tags: string | null;
  role: string;
  is_active: number; // SQLite 用 0/1 存储
  created_at: string;
  updated_at: string;
}

/** 数据库 sessions 行结构 */
interface SessionRow {
  id: string;
  user_id: string;
  expires_at: string;
  ip: string | null;
  user_agent: string | null;
  created_at: string;
}

/** 密码哈希 — scryptSync + 随机 salt，返回 `saltHex:hashHex` 格式字符串 */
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
  let techTags: string[] = [];
  if (typeof row.tech_tags === 'string' && row.tech_tags) {
    try {
      techTags = JSON.parse(row.tech_tags);
    } catch { /* 忽略解析错误，返回空数组 */ }
  }

  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name ?? null,
    bio: row.bio ?? null,
    avatarUrl: row.avatar_url ?? null,
    avatarType: row.avatar_type ?? 'initial',
    githubUrl: row.github_url ?? null,
    websiteUrl: row.website_url ?? null,
    techTags,
    role: (row.role === 'admin' || row.role === 'root' ? row.role : 'user') as UserRole,
    isActive: row.is_active !== 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** 创建新用户 — 邮箱已存在时抛 Error('EMAIL_EXISTS') */
export function createUser(email: string, password: string): SafeUser {
  const db = getDb();

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) {
    const err = new Error('EMAIL_EXISTS');
    err.name = 'EMAIL_EXISTS';
    throw err;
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
    // 执行一次 dummy 验证以均衡时序；忽略结果
    verifyPassword(password, DUMMY_PASSWORD_HASH);
    return null;
  }
  if (!verifyPassword(password, row.password_hash)) return null;
  // 账号被禁用 — 与密码错误返回一致以防枚举
  if (row.is_active === 0) return null;
  return toSafeUser(row);
}

/**
 * 创建 session，返回原始 token（写入 Cookie）
 *
 * 安全：DB 中存储的是 token 的 HMAC 签名值，而非原始 token。
 * 即使数据库泄露，攻击者也无法直接复用 HMAC 值登录。
 *
 * @param ip - 客户端 IP（用于登录历史与异常检测）
 * @param userAgent - 客户端 User-Agent（用于登录历史与设备识别）
 */
export function createSession(userId: string, ip?: string, userAgent?: string): string {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const sessionId = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  db.prepare(
    'INSERT INTO sessions (id, user_id, expires_at, ip, user_agent) VALUES (?, ?, ?, ?, ?)',
  ).run(sessionId, userId, expiresAt, ip ?? null, userAgent ?? null);

  recordLoginHistory(userId, ip, userAgent, true);

  return rawToken;
}

/**
 * 创建 2FA 预认证短期 token
 *
 * 登录成功但用户启用了 2FA 时，不直接创建 session，而是发放一个短期
 * （5 分钟）的加密 token。2FA 验证接口只需 token + TOTP code，无需
 * 再次传输密码，避免密码二次暴露。
 *
 * token 格式：`base64(expiresAt_ts).base64(hmac)`，不可伪造。
 *
 * @param userId - 已通过密码验证的用户 ID
 */
export function create2FAToken(userId: string): string {
  const expiresAt = Date.now() + TWO_FACTOR_TOKEN_TTL_MS;
  const payload = `${userId}:${expiresAt}`;
  const hmac = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const payloadEncoded = Buffer.from(payload).toString('base64url');
  return `${payloadEncoded}.${hmac}`;
}

/**
 * 验证 2FA 预认证 token
 *
 * 验证 token 签名与有效期。成功返回 userId，失败返回 null。
 */
export function verify2FAToken(token: string): string | null {
  try {
    const [payloadEncoded, hmac] = token.split('.');
    if (!payloadEncoded || !hmac) return null;

    const payload = Buffer.from(payloadEncoded, 'base64url').toString('utf8');
    const expectedHmac = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');

    if (!crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(expectedHmac))) {
      return null;
    }

    const [userId, expiresAtStr] = payload.split(':');
    const expiresAt = parseInt(expiresAtStr, 10);
    if (!userId || !Number.isFinite(expiresAt) || expiresAt < Date.now()) {
      return null;
    }

    return userId;
  } catch {
    return null;
  }
}

/**
 * 记录登录历史
 *
 * 每次成功登录调用，用于会话管理页面的"最近登录设备"展示与异常检测。
 */
function recordLoginHistory(
  userId: string,
  ip?: string,
  userAgent?: string,
  success = true,
): void {
  const db = getDb();
  const id = crypto.randomBytes(16).toString('hex');
  db.prepare(
    'INSERT INTO login_history (id, user_id, ip, user_agent, success) VALUES (?, ?, ?, ?, ?)',
  ).run(id, userId, ip ?? null, userAgent ?? null, success ? 1 : 0);
}

/** 登录历史记录 */
export interface LoginHistoryEntry {
  id: string;
  userId: string;
  ip: string | null;
  userAgent: string | null;
  success: boolean;
  createdAt: string;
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

/**
 * 获取 session（含关联用户）
 *
 * 安全：对传入 token 计算 HMAC 后查库，原始 token 不落库。
 * 过期或不存在时返回 null。过期 session 会被自动删除。
 *
 * 安全：被管理员禁用（is_active=0）的账号的 session 立即失效，
 * 即使 cookie 仍存在也无法访问受保护资源。
 */
export function getSession(token: string): SessionData | null {
  const db = getDb();
  const sessionId = hashSessionToken(token);
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId) as
    | SessionRow
    | undefined;
  if (!session) return null;

  // 过期检查
  if (new Date(session.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
    return null;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id) as
    | UserRow
    | undefined;
  if (!userRow) return null;

  // 账号被禁用 — session 立即失效，并主动删除该用户的所有 session
  if (userRow.is_active === 0) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userRow.id);
    return null;
  }

  return {
    session: {
      id: session.id,
      userId: session.user_id,
      expiresAt: session.expires_at,
      ip: session.ip,
      userAgent: session.user_agent,
      createdAt: session.created_at,
    },
    user: toSafeUser(userRow),
  };
}

/**
 * 获取用户的所有活跃 session
 *
 * 用于会话管理页面展示当前登录设备。
 */
export function listUserSessions(userId: string): Array<{
  id: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
}> {
  const db = getDb();
  const rows = db.prepare(
    'SELECT id, ip, user_agent, created_at, expires_at FROM sessions WHERE user_id = ? AND expires_at > datetime(\'now\') ORDER BY created_at DESC',
  ).all(userId) as Array<{
    id: string;
    ip: string | null;
    user_agent: string | null;
    created_at: string;
    expires_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    ip: r.ip,
    userAgent: r.user_agent,
    createdAt: r.created_at,
    expiresAt: r.expires_at,
  }));
}

/**
 * 删除 session（登出）
 *
 * 安全：对传入 token 计算 HMAC 后删除对应 DB 行。
 */
export function deleteSession(token: string): void {
  const db = getDb();
  const sessionId = hashSessionToken(token);
  db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
}

/**
 * 删除指定 session（远程登出）
 *
 * 用于会话管理页面：用户可远程登出其他设备上的 session。
 * 必须先验证 session 属于该用户。
 */
export function deleteSessionById(userId: string, sessionId: string): void {
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?').run(sessionId, userId);
}
