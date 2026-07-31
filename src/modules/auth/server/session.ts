/**
 * @file Session 管理 — 创建 / 校验 / 注销 / 2FA 预认证 token
 *
 * 拆分自 identity.ts。基于 better-sqlite3 + Node.js 内置 crypto 实现。
 *
 * Session 安全模型：
 *   - 原始 token = crypto.randomBytes(32).hex()（256 bit 熵）
 *   - DB 中存储 token 的 HMAC-SHA256 签名值（使用 AUTH_SESSION_SECRET）
 *   - Cookie 中存储原始 token；验证时对原始 token 求 HMAC 后查库
 *   - 数据库泄露时无法直接复用 HMAC 值登录
 *
 * 2FA 预认证 token：
 *   - 登录成功但启用 2FA 时不直接创建 session，发放 5 分钟短期加密 token
 *   - token 格式：`base64url(userId:expiresAt:jti).base64url(hmac)`，不可伪造
 *   - jti 一次性消费，封堵 5 分钟有效期内重放攻击
 */

import crypto from 'node:crypto';
import { AppError } from '@/shared/app-error';
import { getDb } from '@/shared/db';
import { type SafeUser, type UserRow, toSafeUser } from '@/shared/types';
import { recordLoginHistory } from './login-history';

/** Session 有效期（毫秒）— 7 天 */
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** 2FA 预认证 token 有效期（毫秒）— 5 分钟 */
const TWO_FACTOR_TOKEN_TTL_MS = 5 * 60 * 1000;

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
  console.error(
    '[FATAL] AUTH_SESSION_SECRET 环境变量未设置。生产环境必须设置此变量作为 session 签名密钥。\n' +
    '  缺失将导致：进程重启后所有 session 失效，且密钥来源不稳定。\n' +
    '  示例: AUTH_SESSION_SECRET=<32+ 字节随机字符串>'
  );
  process.exit(1);
}

/**
 * 使用 HMAC-SHA256 对 session token 签名
 *
 * 数据库仅存储 HMAC 值，即使数据库泄露攻击者也无法直接复用 token 登录。
 */
function hashSessionToken(token: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex');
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
