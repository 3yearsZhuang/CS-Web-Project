/**
 * @file 管理员操作审计日志 API 路由 — GET /api/admin/actions
 *
 * GET: 查询管理员操作审计日志（可选按 adminId 过滤）
 *
 * 安全控制：
 *   - 必须管理员（requireAdmin 实时从 DB 读取 role 与 is_active）
 *   - Origin 白名单校验
 *   - 速率限制 admin-action:${ip}
 *   - limit 上界 200（服务层夹紧）
 */
import { NextResponse } from 'next/server';
import { requireAdmin, listAdminActions } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  adminActionsLimiter,
} from '@/lib/security';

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
  const limitParam = url.searchParams.get('limit');
  const limit = limitParam ? Number(limitParam) : 50;
  if (!Number.isFinite(limit) || limit < 1) {
    return jsonError('limit 参数不合法', 400);
  }
  const adminId = url.searchParams.get('adminId') || undefined;

  // 5. 查询
  const actions = listAdminActions(adminId, limit);
  return NextResponse.json({ actions });
}
