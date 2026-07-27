/**
 * @file 用户管理
 *
 * 提供管理员对全体用户的管理能力：
 *   - 用户列表（分页 + 搜索）
 *   - 用户资料更新（角色、启用状态、显示名、简介、链接）— 仅 root
 *   - 用户禁用 / 启用 — admin / root
 *   - 用户删除（硬删除）— 仅 root
 *
 * 角色层级：root（超级管理员，唯一） > admin（普通管理员） > user
 *
 * 安全设计：
 *   - root 专属操作（编辑用户、硬删除）由 requireRoot 守卫
 *   - root 账号不可被降级 / 禁用 / 删除（唯一且永久）
 *   - 自我保护：管理员不能降级自己、删除自己、禁用自己（防止锁定）
 *   - 审计：所有写操作记录到 admin_actions 表（含 root 自身操作）
 *   - 删除用户时级联清理 sessions / activity_participations / admin_actions
 *   - 用户列表不返回 password_hash
 *
 * 拆分自 src/server/admin.ts。
 */
import { getDb } from '../db';
import {
  toSafeUser,
  isAdminRole,
  type SafeUser,
  type UserRow,
  type UserRole,
} from '../auth/identity';
import { validateProfileFields, type ProfileFields } from '@/lib/shared/user-fields';
import { computePagination, computeTotalPages } from '@/lib/shared/pagination';
import { validateTechTags } from '@/lib/shared/tech-tags';
import { logAdminAction, type AuditContext } from './audit';

/** 管理员可编辑的用户字段 */
export interface AdminUserUpdate extends ProfileFields {
  role?: UserRole;
  isActive?: boolean;
  /** 技术方向标签（可选，key 数组） */
  techTags?: string[];
}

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
 * 统计当前启用的管理员数量
 *
 * 用于"最后管理员保护"：禁止降级或删除最后一个 active admin，
 * 防止系统失去所有管理员导致无法管理。
 */
function countActiveAdmins(): number {
  const db = getDb();
  const row = db
    .prepare("SELECT COUNT(*) as cnt FROM users WHERE role IN ('admin', 'content_moderator', 'exam_admin', 'task_publisher') AND is_active = 1")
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
  const { page: safePage, pageSize: safePageSize, offset } = computePagination({
    page,
    pageSize,
    defaultPageSize: 50,
    maxPageSize: 200,
  });

  const rows = db
    .prepare(
      `SELECT * FROM users ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...args, safePageSize, offset) as UserRow[];

  const totalPages = computeTotalPages(total, safePageSize);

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
 * 管理员更新用户 — 校验失败抛 Error('VALIDATION_ERROR' | 'NOT_FOUND' | 'SELF_DEMOTE' | 'SELF_DISABLE' | 'LAST_ADMIN' | 'ROOT_PROTECTED')
 *
 * 仅 root 可调用（路由层用 requireRoot 守卫）。
 *
 * root 保护：target.role === 'root' 时拒绝任何字段变更（root 不可被任何角色修改）
 * 自我保护：
 *   - 不能降级自己（role user→admin 时跳过）
 *   - 不能禁用自己
 * 最后管理员保护：
 *   - 不能降级最后一个 active admin
 *   - 不能禁用最后一个 active admin
 *
 * 角色变更仅限 user ↔ admin；不允许将任何人提升为 root（root 仅通过 CLI 创建）。
 */
export function updateUserByAdmin(
  adminId: string,
  targetUserId: string,
  update: AdminUserUpdate,
  auditCtx?: AuditContext,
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

  // root 账号不可被任何角色修改（包括另一个 root 也不行）
  if (target.role === 'root') {
    const err = new Error('超级管理员账号不可被修改');
    err.name = 'ROOT_PROTECTED';
    throw err;
  }

  const sets: string[] = [];
  const values: unknown[] = [];
  const auditDetails: Record<string, unknown> = {};

  // 用户资料四字段（displayName / bio / githubUrl / websiteUrl）统一校验
  const fieldsValidation = validateProfileFields(update);
  if (!fieldsValidation.ok) {
    const err = new Error(fieldsValidation.error || '输入校验失败');
    err.name = 'VALIDATION_ERROR';
    throw err;
  }
  const clean = fieldsValidation.clean;
  if (clean.displayName !== undefined) {
    sets.push('display_name = ?');
    values.push(clean.displayName);
    auditDetails.displayName = clean.displayName;
  }
  if (clean.bio !== undefined) {
    sets.push('bio = ?');
    values.push(clean.bio);
    auditDetails.bio = clean.bio;
  }
  if (clean.githubUrl !== undefined) {
    sets.push('github_url = ?');
    values.push(clean.githubUrl);
    auditDetails.githubUrl = clean.githubUrl;
  }
  if (clean.websiteUrl !== undefined) {
    sets.push('website_url = ?');
    values.push(clean.websiteUrl);
    auditDetails.websiteUrl = clean.websiteUrl;
  }

  // 技术方向标签
  if (update.techTags !== undefined) {
    const tagsValidation = validateTechTags(update.techTags);
    if (!tagsValidation.ok) {
      const err = new Error(tagsValidation.error);
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    sets.push('tech_tags = ?');
    const tagsJson = JSON.stringify(tagsValidation.tags);
    values.push(tagsJson);
    auditDetails.techTags = tagsValidation.tags;
  }

  // 角色 — 允许所有管理角色
  if (update.role !== undefined) {
    const validRoles = ['user', 'admin', 'content_moderator', 'exam_admin', 'task_publisher'];
    if (!validRoles.includes(update.role)) {
      const err = new Error(`角色必须为 ${validRoles.join(' / ')}`);
      err.name = 'VALIDATION_ERROR';
      throw err;
    }
    if (adminId === targetUserId && update.role !== target.role) {
      const err = new Error('不能修改自己的角色');
      err.name = 'SELF_DEMOTE';
      throw err;
    }
    // 最后管理员保护：降级最后一个 active admin 会导致系统失去管理员
    if (
      update.role === 'user' &&
      isAdminRole(target.role) &&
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
      isAdminRole(target.role) &&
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
  logAdminAction(adminId, 'update_user', targetUserId, auditDetails, auditCtx?.ip, auditCtx?.userAgent);

  // 如果禁用了用户，删除其所有 session
  if (update.isActive === false && target.is_active === 1) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetUserId);
  }

  return toSafeUser(updated);
}

/**
 * 管理员禁用 / 启用用户 — admin / root 均可调用
 *
 * 与 updateUserByAdmin 的 isActive 分支功能等价，但作为独立接口暴露给普通管理员
 * （updateUserByAdmin 仅 root 可调用）。
 *
 * root 保护：target.role === 'root' 时拒绝（root 不可被禁用）
 * 跨级保护：普通管理员不可禁用 / 启用其他管理员（仅 root 可操作 admin 目标）
 * 自我保护：不能禁用自己
 * 最后管理员保护：不能禁用最后一个 active admin
 *
 * 校验失败抛 Error('NOT_FOUND' | 'ROOT_PROTECTED' | 'FORBIDDEN' | 'SELF_DISABLE' | 'LAST_ADMIN' | 'NO_CHANGE')
 */
export function setUserActiveByAdmin(
  adminId: string,
  targetUserId: string,
  active: boolean,
  auditCtx?: AuditContext,
): SafeUser {
  const db = getDb();
  const admin = db.prepare('SELECT role FROM users WHERE id = ?').get(adminId) as
    | { role: string }
    | undefined;
  if (!admin) {
    const err = new Error('操作者不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }
  const isAdminOperator = admin.role !== 'root';

  const target = db.prepare('SELECT id, role, is_active FROM users WHERE id = ?').get(targetUserId) as
    | { id: string; role: string; is_active: number }
    | undefined;
  if (!target) {
    const err = new Error('用户不存在');
    err.name = 'NOT_FOUND';
    throw err;
  }

  // root 不可被禁用
  if (target.role === 'root' && !active) {
    const err = new Error('超级管理员账号不可被禁用');
    err.name = 'ROOT_PROTECTED';
    throw err;
  }

  // 跨级保护：普通管理员不可禁用 / 启用其他管理员（仅 root 可操作 admin 目标）
  if (isAdminOperator && isAdminRole(target.role)) {
    const err = new Error('普通管理员不可操作其他管理员账号');
    err.name = 'FORBIDDEN';
    throw err;
  }

  // 自我保护：不能禁用自己
  if (adminId === targetUserId && !active && target.is_active === 1) {
    const err = new Error('不能禁用自己的账号');
    err.name = 'SELF_DISABLE';
    throw err;
  }

  // 最后管理员保护：禁用最后一个 active admin
  if (
    !active &&
    target.is_active === 1 &&
    isAdminRole(target.role) &&
    countActiveAdmins() <= 1
  ) {
    const err = new Error('不能禁用最后一个管理员，请先提升其他用户为管理员');
    err.name = 'LAST_ADMIN';
    throw err;
  }

  const newActive = active ? 1 : 0;
  if (target.is_active === newActive) {
    const err = new Error('状态无变化');
    err.name = 'NO_CHANGE';
    throw err;
  }

  db.prepare("UPDATE users SET is_active = ?, updated_at = datetime('now') WHERE id = ?").run(
    newActive,
    targetUserId,
  );

  // 审计日志
  logAdminAction(adminId, active ? 'enable_user' : 'disable_user', targetUserId, {
    from: target.is_active === 1,
    to: active,
  }, auditCtx?.ip, auditCtx?.userAgent);

  // 禁用时删除其所有 session
  if (!active && target.is_active === 1) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetUserId);
  }

  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(targetUserId) as UserRow;
  return toSafeUser(updated);
}

/**
 * 管理员删除用户（硬删除）— 校验失败抛 Error('NOT_FOUND' | 'SELF_DELETE' | 'LAST_ADMIN' | 'ROOT_PROTECTED')
 *
 * 仅 root 可调用（路由层用 requireRoot 守卫）。
 *
 * root 保护：target.role === 'root' 时拒绝（root 不可被删除）
 * 自我保护：不能删除自己
 * 最后管理员保护：不能删除最后一个 active admin
 * 级联清理：sessions / activity_participations（FK ON DELETE CASCADE）
 * 审计保留：admin_actions 的 admin_id FK 为 ON DELETE SET NULL，
 *           删除管理员后审计记录保留（admin_id 置 NULL），防销毁证据
 */
export function deleteUserByAdmin(adminId: string, targetUserId: string, auditCtx?: AuditContext): void {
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

  // root 账号不可被删除
  if (target.role === 'root') {
    const err = new Error('超级管理员账号不可被删除');
    err.name = 'ROOT_PROTECTED';
    throw err;
  }

  // 最后管理员保护：删除最后一个 active admin 会导致系统失去管理员
  if (isAdminRole(target.role) && target.is_active === 1 && countActiveAdmins() <= 1) {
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
  }, auditCtx?.ip, auditCtx?.userAgent);
}
