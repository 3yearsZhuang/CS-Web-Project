/**
 * @file 管理员服务层
 *
 * 提供管理员对全体用户的管理能力，包含：
 *   - 用户列表（分页 + 搜索）
 *   - 用户资料更新（角色、启用状态、显示名、简介、链接）
 *   - 密码重置
 *   - 用户删除（硬删除）
 *   - 管理员操作审计日志
 *
 * 安全设计（identity-and-secrets specialist）：
 *   - 所有操作必须由 role='admin' 用户发起
 *   - 自我保护：管理员不能降级自己、删除自己、禁用自己（防止锁定）
 *   - 审计：所有写操作记录到 admin_actions 表
 *   - 密码重置使用与注册相同的 scrypt 哈希
 *   - 删除用户时级联清理 sessions / activity_participations / admin_actions
 *   - 用户列表不返回 password_hash
 */
import crypto from 'node:crypto';
import { getDb } from './db';
import { toSafeUser, hashPassword, type SafeUser, type UserRow, type UserRole } from './auth';
import { AUTH_COOKIE_NAME } from '@/lib/auth-constants';
import { PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH } from '@/lib/auth-constants';
import { getSession } from './auth';
import { getCookieValue } from '@/lib/security';
import { NextResponse } from 'next/server';

/** 管理员操作审计记录 */
export interface AdminAction {
  id: string;
  adminId: string;
  action: string;
  targetUserId: string | null;
  details: string | null;
  createdAt: string;
}

/** 管理员可编辑的用户字段 */
export interface AdminUserUpdate {
  displayName?: string | null;
  bio?: string | null;
  githubUrl?: string | null;
  websiteUrl?: string | null;
  role?: UserRole;
  isActive?: boolean;
}

/** 字段长度限制（与 profile.ts 一致） */
const LIMITS = {
  DISPLAY_NAME_MAX: 32,
  BIO_MAX: 200,
  URL_MAX: 500,
} as const;

/** 列表分页参数 */
export interface ListUsersParams {
  /** 搜索关键词（匹配 email 或 display_name） */
  search?: string;
  /** 角色筛选 */
  role?: UserRole | 'all';
  /** 启用状态筛选 */
  active?: 'all' | 'active' | 'inactive';
  /** 每页数量（默认 50，上限 200） */
  pageSize?: number;
  /** 页码（从 1 开始） */
  page?: number;
}

/** 用户列表结果 */
export interface UserListResult {
  users: SafeUser[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

/**
 * 从请求中提取管理员身份
 *
 * 返回值：
 *   - { ok: true, user }  请求由管理员发起
 *   - { ok: false, response }  未登录/非管理员/账号禁用，附带错误响应
 *
 * 安全：每次请求从 DB 实时读取 role 与 is_active，不依赖 session 缓存。
 */
export function requireAdmin(req: Request):
  | { ok: true; user: SafeUser }
  | { ok: false; response: NextResponse } {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return { ok: false, response: NextResponse.json({ error: '未登录' }, { status: 401 }) };
  }

  const session = getSession(token);
  if (!session) {
    return { ok: false, response: NextResponse.json({ error: '未登录' }, { status: 401 }) };
  }

  // 实时从 DB 读取用户行（session.user 可能是缓存的旧 role）
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user.id) as
    | UserRow
    | undefined;
  if (!row) {
    return { ok: false, response: NextResponse.json({ error: '用户不存在' }, { status: 401 }) };
  }

  if (row.role !== 'admin') {
    return { ok: false, response: NextResponse.json({ error: '权限不足' }, { status: 403 }) };
  }

  if (row.is_active === 0) {
    return { ok: false, response: NextResponse.json({ error: '账号已被禁用' }, { status: 403 }) };
  }

  return { ok: true, user: toSafeUser(row) };
}

/** URL 格式校验（http/https） */
function isValidUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * 统计当前启用的管理员数量
 *
 * 用于"最后管理员保护"：禁止降级或删除最后一个 active admin，
 * 防止系统失去所有管理员导致无法管理。
 */
function countActiveAdmins(): number {
  const db = getDb();
  const row = db
    .prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'admin' AND is_active = 1")
    .get() as { cnt: number };
  return row.cnt;
}

/**
 * 列出所有用户（分页 + 搜索 + 筛选）
 *
 * 不返回 password_hash。
 */
export function listUsers(params: ListUsersParams = {}): UserListResult {
  const db = getDb();
  const {
    search,
    role = 'all',
    active = 'all',
    pageSize = 50,
    page = 1,
  } = params;

  const conditions: string[] = [];
  const args: unknown[] = [];

  if (search) {
    conditions.push('(email LIKE ? OR display_name LIKE ?)');
    const kw = `%${search}%`;
    args.push(kw, kw);
  }

  if (role !== 'all') {
    conditions.push('role = ?');
    args.push(role);
  }

  if (active === 'active') {
    conditions.push('is_active = 1');
  } else if (active === 'inactive') {
    conditions.push('is_active = 0');
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // 总数
  const total = (db.prepare(`SELECT COUNT(*) as cnt FROM users ${where}`).get(...args) as {
    cnt: number;
  }).cnt;

  // 分页
  const safePageSize = Math.min(Math.max(1, pageSize), 200);
  const safePage = Math.max(1, page);
  const offset = (safePage - 1) * safePageSize;

  const rows = db
    .prepare(
      `SELECT * FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...args, safePageSize, offset) as UserRow[];

  const totalPages = Math.max(1, Math.ceil(total / safePageSize));

  return {
    users: rows.map(toSafeUser),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  };
}

/**
 * 获取单个用户（管理员查看）
 */
export function getUserById(userId: string): SafeUser | null {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as
    | UserRow
    | undefined;
  return row ? toSafeUser(row) : null;
}

/**
 * 记录管理员操作审计日志
 *
 * 导出供其他服务（如 password-reset）复用，确保审计格式统一。
 */
export function logAdminAction(
  adminId: string,
  action: string,
  targetUserId: string | null,
  details?: Record<string, unknown> | null,
): void {
  const db = getDb();
  const id = crypto.randomUUID();
  const detailsStr = details ? JSON.stringify(details) : null;
  db.prepare(
    'INSERT INTO admin_actions (id, admin_id, action, target_user_id, details) VALUES (?, ?, ?, ?, ?)',
  ).run(id, adminId, action, targetUserId, detailsStr);
}

/**
 * 查询管理员操作审计日志
 */
export function listAdminActions(adminId?: string, limit = 50): AdminAction[] {
  const db = getDb();
  const safeLimit = Math.min(Math.max(1, limit), 200);
  if (adminId) {
    return db
      .prepare(
        'SELECT id, admin_id, action, target_user_id, details, created_at FROM admin_actions WHERE admin_id = ? ORDER BY created_at DESC LIMIT ?',
      )
      .all(adminId, safeLimit) as AdminAction[];
  }
  return db
    .prepare(
      'SELECT id, admin_id, action, target_user_id, details, created_at FROM admin_actions ORDER BY created_at DESC LIMIT ?',
    )
    .all(safeLimit) as AdminAction[];
}

/**
 * 管理员更新用户
 *
 * 自我保护：
 *   - 不能降级自己（role user→admin 时跳过）
 *   - 不能禁用自己
 * 最后管理员保护：
 *   - 不能降级最后一个 active admin
 *   - 不能禁用最后一个 active admin
 *
 * @throws Error('VALIDATION_ERROR' | 'NOT_FOUND' | 'SELF_DEMOTE' | 'SELF_DISABLE' | 'LAST_ADMIN')
 */
export function updateUserByAdmin(
  adminId: string,
  targetUserId: string,
  update: AdminUserUpdate,
): SafeUser {
  const db = getDb();
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(targetUserId) as
    | UserRow
    | undefined;
  if (!target) {
    const err = new Error('用户不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  const sets: string[] = [];
  const values: unknown[] = [];
  const auditDetails: Record<string, unknown> = {};

  // 显示名
  if (update.displayName !== undefined) {
    const name = update.displayName?.trim() ?? '';
    if (name.length > LIMITS.DISPLAY_NAME_MAX) {
      const err = new Error(`显示名不能超过 ${LIMITS.DISPLAY_NAME_MAX} 个字符`);
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    sets.push('display_name = ?');
    values.push(name || null);
    auditDetails.displayName = name || null;
  }

  // 简介
  if (update.bio !== undefined) {
    const bio = update.bio?.trim() ?? '';
    if (bio.length > LIMITS.BIO_MAX) {
      const err = new Error(`个人简介不能超过 ${LIMITS.BIO_MAX} 个字符`);
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    sets.push('bio = ?');
    values.push(bio || null);
    auditDetails.bio = bio || null;
  }

  // GitHub 链接
  if (update.githubUrl !== undefined) {
    const url = update.githubUrl?.trim() ?? '';
    if (url && !isValidUrl(url)) {
      const err = new Error('GitHub 链接格式不正确');
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    if (url.length > LIMITS.URL_MAX) {
      const err = new Error('链接过长');
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    sets.push('github_url = ?');
    values.push(url || null);
    auditDetails.githubUrl = url || null;
  }

  // 个人网站
  if (update.websiteUrl !== undefined) {
    const url = update.websiteUrl?.trim() ?? '';
    if (url && !isValidUrl(url)) {
      const err = new Error('个人网站链接格式不正确');
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    if (url.length > LIMITS.URL_MAX) {
      const err = new Error('链接过长');
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    sets.push('website_url = ?');
    values.push(url || null);
    auditDetails.websiteUrl = url || null;
  }

  // 角色 — 自我保护：不能降级自己
  if (update.role !== undefined) {
    if (update.role !== 'user' && update.role !== 'admin') {
      const err = new Error('角色必须为 user 或 admin');
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    if (adminId === targetUserId && update.role === 'user' && target.role === 'admin') {
      const err = new Error('不能降级自己的管理员权限');
      err.name = 'SELF_DEMOTE';
      throw err;
    }
    // 最后管理员保护：降级最后一个 active admin 会导致系统失去管理员
    if (
      update.role === 'user' &&
      target.role === 'admin' &&
      target.is_active === 1 &&
      countActiveAdmins() <= 1
    ) {
      const err = new Error('不能降级最后一个管理员，请先提升其他用户为管理员');
      err.name = 'LAST_ADMIN';
      throw err;
    }
    if (target.role !== update.role) {
      sets.push('role = ?');
      values.push(update.role);
      auditDetails.role = { from: target.role, to: update.role };
    }
  }

  // 启用状态 — 自我保护：不能禁用自己
  if (update.isActive !== undefined) {
    const newActive = update.isActive ? 1 : 0;
    if (adminId === targetUserId && newActive === 0 && target.is_active === 1) {
      const err = new Error('不能禁用自己的账号');
      err.name = 'SELF_DISABLE';
      throw err;
    }
    // 最后管理员保护：禁用最后一个 active admin 会导致系统失去管理员
    if (
      newActive === 0 &&
      target.is_active === 1 &&
      target.role === 'admin' &&
      countActiveAdmins() <= 1
    ) {
      const err = new Error('不能禁用最后一个管理员，请先提升其他用户为管理员');
      err.name = 'LAST_ADMIN';
      throw err;
    }
    if (target.is_active !== newActive) {
      sets.push('is_active = ?');
      values.push(newActive);
      auditDetails.isActive = { from: target.is_active === 1, to: update.isActive };
    }
  }

  if (sets.length === 0) {
    // 无更新字段
    return toSafeUser(target);
  }

  sets.push("updated_at = datetime('now')");
  values.push(targetUserId);

  db.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`).run(...values);

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(targetUserId) as UserRow;

  // 审计日志
  logAdminAction(adminId, 'update_user', targetUserId, auditDetails);

  // 如果禁用了用户，删除其所有 session
  if (update.isActive === false && target.is_active === 1) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetUserId);
  }

  return toSafeUser(updated);
}

/**
 * 管理员重置用户密码
 *
 * 安全：
 *   - 新密码长度校验（与注册一致 6-1024）
 *   - 使用 scrypt 重新哈希
 *   - 重置后强制该用户所有 session 失效
 *
 * @throws Error('VALIDATION_ERROR' | 'NOT_FOUND')
 */
export function resetUserPassword(
  adminId: string,
  targetUserId: string,
  newPassword: string,
): void {
  if (
    typeof newPassword !== 'string' ||
    newPassword.length < PASSWORD_MIN_LENGTH ||
    newPassword.length > PASSWORD_MAX_LENGTH
  ) {
    const err = new Error(
      `密码长度必须在 ${PASSWORD_MIN_LENGTH}-${PASSWORD_MAX_LENGTH} 之间`,
    );
    err.name = 'VALIDATION_ERROR';
    throw err;
  }

  const db = getDb();
  const target = db.prepare('SELECT id, email FROM users WHERE id = ?').get(targetUserId) as
    | { id: string; email: string }
    | undefined;
  if (!target) {
    const err = new Error('用户不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  const passwordHash = hashPassword(newPassword);
  db.prepare(
    "UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?",
  ).run(passwordHash, targetUserId);

  // 重置密码后使该用户所有 session 失效（强制重新登录）
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetUserId);

  // 审计日志（不记录密码本身）
  logAdminAction(adminId, 'reset_password', targetUserId, { email: target.email });
}

/**
 * 管理员删除用户（硬删除）
 *
 * 自我保护：不能删除自己
 * 最后管理员保护：不能删除最后一个 active admin
 * 级联清理：sessions / activity_participations（FK ON DELETE CASCADE）
 * 审计保留：admin_actions 的 admin_id FK 为 ON DELETE SET NULL，
 *           删除管理员后审计记录保留（admin_id 置 NULL），防销毁证据
 *
 * @throws Error('NOT_FOUND' | 'SELF_DELETE' | 'LAST_ADMIN')
 */
export function deleteUserByAdmin(adminId: string, targetUserId: string): void {
  if (adminId === targetUserId) {
    const err = new Error('不能删除自己的账号');
    err.name = 'SELF_DELETE';
    throw err;
  }

  const db = getDb();
  const target = db.prepare('SELECT id, email, role, is_active FROM users WHERE id = ?').get(targetUserId) as
    | { id: string; email: string; role: string; is_active: number }
    | undefined;
  if (!target) {
    const err = new Error('用户不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  // 最后管理员保护：删除最后一个 active admin 会导致系统失去管理员
  if (target.role === 'admin' && target.is_active === 1 && countActiveAdmins() <= 1) {
    const err = new Error('不能删除最后一个管理员，请先提升其他用户为管理员');
    err.name = 'LAST_ADMIN';
    throw err;
  }

  // 先删除关联的 session 与 activity（FK 已配置 CASCADE，但显式删除更安全）
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetUserId);
  db.prepare('DELETE FROM activity_participations WHERE user_id = ?').run(targetUserId);

  // 删除用户行
  db.prepare('DELETE FROM users WHERE id = ?').run(targetUserId);

  // 审计日志（target_user_id 不能用 FK，因为用户已被删除；存到 details）
  logAdminAction(adminId, 'delete_user', null, {
    deletedUserId: targetUserId,
    email: target.email,
    role: target.role,
  });
}
