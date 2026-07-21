/**
 * @file 用户列表 API 路由 — GET /api/admin/users
 *
 * GET: 分页查询全体用户（支持搜索、角色 / 启用状态筛选）
 *
 * 安全控制：
 *   - 必须管理员（requireAdmin 实时从 DB 读取 role 与 is_active，不依赖 session 缓存）
 *   - Origin 白名单校验（防 CSRF）
 *   - 速率限制 admin-action:${ip}（每 IP 每分钟 30 次）
 *   - 不返回 password_hash
 */
import { NextResponse } from 'next/server';
import { listUsers, requireAdmin } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  adminActionsLimiter,
} from '@/lib/security';
import type { UserRole } from '@/server/auth';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function GET(req: Request) {
  // 1. 管理员身份校验
  const admin = requireAdmin(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 3. 速率限制
  const ip = getClientIp(req);
  const rateKey = `admin-action:${ip}`;
  if (!adminActionsLimiter.check(rateKey)) {
    const retryAfter = adminActionsLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. 解析查询参数
  const url = new URL(req.url);
  const search = url.searchParams.get('search') || undefined;

  const roleParam = url.searchParams.get('role') || 'all';
  let role: UserRole | 'all' = 'all';
  if (roleParam === 'user' || roleParam === 'admin') {
    role = roleParam;
  } else if (roleParam !== 'all') {
    return jsonError('role 参数不合法', 400);
  }

  const activeParam = url.searchParams.get('active') || 'all';
  let active: 'all' | 'active' | 'inactive' = 'all';
  if (activeParam === 'active' || activeParam === 'inactive') {
    active = activeParam;
  } else if (activeParam !== 'all') {
    return jsonError('active 参数不合法', 400);
  }

  const pageSize = Number(url.searchParams.get('pageSize')) || 50;
  const page = Number(url.searchParams.get('page')) || 1;

  // 5. 查询
  const result = listUsers({ search, role, active, pageSize, page });
  return NextResponse.json(result);
}
