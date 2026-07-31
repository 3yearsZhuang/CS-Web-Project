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
import { AppError } from '@/shared/app-error';
import { getDb } from '@/shared/db';
import { logger } from '@/shared/logger';
import { PASSWORD_HISTORY_LIMIT } from '@/shared/config/auth-constants';
import { type SafeUser, type UserRow, type UserRole, type LoginHistoryEntry, isAdminRole } from '../types';

export { type SafeUser, type UserRow, type LoginHistoryEntry, isAdminRole };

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
  logger.warn(
    'AUTH_SESSION_SECRET 未设置，生产环境将使用进程级随机密钥，重启后所有 session 失效。请通过环境变量设置稳定的随机密钥。',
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
 * 创建 session，返回原始 token（写入 Cookie）
 *
 * 安全：DB 中存储的是 token 的 HMAC 签名值，而非原始 token。
 * 即使数据库泄露，攻击者也无法直接复用 HMAC 值登录。
 *
 * 安全：纵深防御 — 所有创建 session 的路径（密码登录 / 注册 / 2FA / OAuth）
 * 统一在此校验 is_active。即使上游守卫失效（如 OAuth verifyGitHubCallback
 * 未校验禁用状态），此处也能兜底拦截，防止被禁用账号获取新 session。
 *
 * @param ip - 客户端 IP（用于登录历史与异常检测）
 * @param userAgent - 客户端 User-Agent（用于登录历史与设备识别）
 * @throws AppError code='USER_NOT_FOUND' 用户不存在
 * @throws AppError code='ACCOUNT_DISABLED' 账号已被禁用
 */
export function createSession(userId: string, ip?: string, userAgent?: string): string {
  const db = getDb();

  const userRow = db.prepare('SELECT is_active FROM users WHERE id = ?').get(userId) as
    | { is_active: number }
    | undefined;
  if (!userRow) {
    throw new AppError('用户不存在', 'USER_NOT_FOUND');
  }
  if (userRow.is_active === 0) {
    throw new AppError('账号已被禁用', 'ACCOUNT_DISABLED');
  }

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
 * 已消费的 2FA 预认证 token jti 集合
 *
 * 安全：token 验证成功后立即把 jti 加入此集合，同一 token 再次验证时
 * 直接拒绝，封堵 5 分钟有效期内反复创建 session 的重放攻击。
 *
 * 单进程内存实现 — 与 OAuth stateStore 同约束：仅支持单实例部署。
 * 过期 jti 由 pruneConsumed2FAJtis 定时清理，避免集合无限膨胀。
 */
const consumed2FAJtis = new Set<string>();

/** 上次清理 consumed2FAJtis 的时间戳（每小时清理一次） */
let lastConsumed2FAJtiPruneAt = 0;

/** 清理过期的已消费 jti（每小时调用一次，惰性触发） */
function pruneConsumed2FAJtis(): void {
  const now = Date.now();
  if (now - lastConsumed2FAJtiPruneAt < 60 * 60 * 1000) return;
  lastConsumed2FAJtiPruneAt = now;
  // Set 无法按值删除过期项，直接清空整个集合更简单且安全
  // （所有 token 5 分钟过期，1 小时后集合内所有 jti 必然已失效）
  consumed2FAJtis.clear();
}

/**
 * 创建 2FA 预认证短期 token
 *
 * 登录成功但用户启用了 2FA 时，不直接创建 session，而是发放一个短期
 * （5 分钟）的加密 token。2FA 验证接口只需 token + TOTP code，无需
 * 再次传输密码，避免密码二次暴露。
 *
 * 安全：
 *   - token 包含 jti（随机 16 字节 hex），验证成功后加入 consumed 集合，
 *     同一 token 只能用一次，封堵 5 分钟有效期内重放攻击。
 *   - token 格式：`base64url(userId:expiresAt:jti).base64url(hmac)`，不可伪造。
 *
 * @param userId - 已通过密码验证的用户 ID
 */
export function create2FAToken(userId: string): string {
  const expiresAt = Date.now() + TWO_FACTOR_TOKEN_TTL_MS;
  const jti = crypto.randomBytes(16).toString('hex');
  const payload = `${userId}:${expiresAt}:${jti}`;
  const hmac = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const payloadEncoded = Buffer.from(payload).toString('base64url');
  return `${payloadEncoded}.${hmac}`;
}

/**
 * 验证 2FA 预认证 token
 *
 * 验证 token 签名、有效期与消费状态。成功返回 userId 并把 jti 加入
 * consumed 集合（同一 token 再次验证返回 null），失败返回 null。
 *
 * 安全：jti 消费标记在内存中，进程重启后集合清空，但此时所有已签发
 * token 的 HMAC 密钥（SESSION_SECRET）在开发环境也会变化（随机密钥），
 * 旧 token 自然失效；生产环境 SESSION_SECRET 稳定但进程重启概率低。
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

    const [userId, expiresAtStr, jti] = payload.split(':');
    const expiresAt = parseInt(expiresAtStr, 10);
    if (!userId || !jti || !Number.isFinite(expiresAt) || expiresAt < Date.now()) {
      return null;
    }

    // 重放防护：同一 jti 只能消费一次
    pruneConsumed2FAJtis();
    if (consumed2FAJtis.has(jti)) {
      return null;
    }
    consumed2FAJtis.add(jti);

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
export function getSession(token: string): { session: { id: string; userId: string; expiresAt: string; ip: string | null; userAgent: string | null; createdAt: string; }; user: SafeUser; } | null {
  const db = getDb();
  const sessionId = hashSessionToken(token);
  const session = db.prepare('SELECT * FROM sessions WHERE id = ?').get(sessionId) as
    | SessionRow
    | undefined;
  if (!session) return null;

  if (new Date(session.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
    return null;
  }

  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user_id) as
    | UserRow
    | undefined;
  if (!userRow) return null;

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
  // R17 / ADR-016 同类修复：expires_at 以 ISO 8601（T 分隔符）存储，
  // 与 datetime('now')（空格分隔符）直接字符串比较时 T(0x54) > 空格(0x20)，
  // 过期当天的 session 仍会显示。用 datetime(expires_at) 归一化。
  const rows = db.prepare(
    'SELECT id, ip, user_agent, created_at, expires_at FROM sessions WHERE user_id = ? AND datetime(expires_at) > datetime(\'now\') ORDER BY created_at DESC',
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
