/**
 * @file 管理员身份校验守卫
 *
 * 提供请求级别的管理员身份校验与高危操作二次密码确认。
 *
 * 设计：
 *   - requireAdmin / requireRoot 从 DB 实时读取 role 与 is_active（不依赖 session 缓存）
 *   - requirePasswordConfirmation 用于保护敏感操作（删除用户、修改角色权限、自定义重置密码等）
 *   - 密码不落盘，不记录到审计日志
 *
 * 拆分自 src/server/admin.ts。
 */
import { getDb } from '@/shared/db';
import { toSafeUser, isAdminRole, type SafeUser, type UserRow } from '@/shared/types';
import { verifyPassword } from '@/shared/security';
import {
  getSession,
  hasModulePermission,
  type AdminModule,
} from '@/modules/auth/server';
import { AUTH_COOKIE_NAME } from '@/modules/auth/types/constants';
import { getCookieValue } from '@/shared/security/security';
import { NextResponse } from 'next/server';

/**
 * 从请求中提取管理员身份（admin 或 root 均放行）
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

  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(session.user.id) as
    | UserRow
    | undefined;
  if (!row) {
    return { ok: false, response: NextResponse.json({ error: '用户不存在' }, { status: 401 }) };
  }

  if (!isAdminRole(row.role)) {
    return { ok: false, response: NextResponse.json({ error: '权限不足' }, { status: 403 }) };
  }

  if (row.is_active === 0) {
    return { ok: false, response: NextResponse.json({ error: '账号已被禁用' }, { status: 403 }) };
  }

  return { ok: true, user: toSafeUser(row) };
}

/**
 * 从请求中提取超级管理员身份（仅 root 放行）
 *
 * 用于保护 root 专属端点：编辑用户、硬删除、自定义重置密码、日志管理。
 *
 * 返回值同 requireAdmin，但仅在 role='root' 时 ok: true。
 */
export function requireRoot(req: Request):
  | { ok: true; user: SafeUser }
  | { ok: false; response: NextResponse } {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin;
  if (admin.user.role !== 'root') {
    return { ok: false, response: NextResponse.json({ error: '需要超级管理员权限' }, { status: 403 }) };
  }
  return { ok: true, user: admin.user };
}

/**
 * 从请求中提取具有指定模块权限的管理员身份
 *
 * 在 requireAdmin 基础上增加模块级细粒度校验：
 *   - admin/root 全放行
 *   - content_moderator 仅 'forum' 模块放行
 *   - exam_admin 仅 'exam' 模块放行
 *   - task_publisher 仅 'task' 模块放行
 *
 * 用法：const admin = requireModuleAdmin(req, 'exam');
 * 替代在各路由内重复定义本地 requireXxxAdmin 函数。
 */
export function requireModuleAdmin(req: Request, module: AdminModule):
  | { ok: true; user: SafeUser }
  | { ok: false; response: NextResponse } {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin;
  if (!hasModulePermission(admin.user.role, module)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: `无权限：此操作需要 ${module} 模块管理权限`, code: 'MODULE_FORBIDDEN' },
        { status: 403 },
      ),
    };
  }
  return { ok: true, user: admin.user };
}

/**
 * 高危操作二次密码确认
 *
 * 用于保护敏感操作（删除用户、修改角色权限、自定义重置密码等）。
 * 路由层解析 body 后传入密码，服务端重新验证密码通过后才放行。
 *
 * 安全设计：
 *   - 每次高危操作都重新验证密码（不依赖 session 超时前的一次性验证）
 *   - scrypt 同步计算，API 路由层不感知（纯校验逻辑）
 *   - 密码不落盘，不记录到审计日志
 *
 * @param req — 原始请求（用于提取 Cookie 获取管理员身份）
 * @param password — 路由层已解析的密码确认字符串
 * @returns { ok: true, user } 或 { ok: false, response }
 */
export function requirePasswordConfirmation(
  req: Request,
  password: string,
):
  | { ok: true; user: SafeUser }
  | { ok: false; response: NextResponse } {
  const admin = requireAdmin(req);
  if (!admin.ok) return admin;

  if (!password) {
    return { ok: false, response: NextResponse.json({ error: '高危操作需要输入密码确认', code: 'PASSWORD_REQUIRED' }, { status: 403 }) };
  }

  const db = getDb();
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(admin.user.id) as
    | { password_hash: string }
    | undefined;
  if (!row) {
    return { ok: false, response: NextResponse.json({ error: '用户不存在' }, { status: 401 }) };
  }

  if (!verifyPassword(password, row.password_hash)) {
    return { ok: false, response: NextResponse.json({ error: '密码错误', code: 'WRONG_PASSWORD' }, { status: 403 }) };
  }

  return { ok: true, user: admin.user };
}