/**
 * @file 管理员操作审计日志 API 路由 — GET / DELETE /api/admin/actions
 *
 * GET:    查询管理员操作审计日志 — 仅 root（可选按 adminId / action 过滤）
 * DELETE: 批量删除早于指定时间的审计日志 — 仅 root
 *
 * 安全控制：
 *   - 必须超级管理员（requireRoot 仅放行 role='root'）
 *   - Origin 白名单校验 + JSON Content-Type（写操作）
 *   - 速率限制 admin-action:${ip}
 *   - limit 上界 200（服务层夹紧）
 *   - 批量删除本身也会记录一条 action='delete_log' 的审计日志（自我审计）
 */
import { NextResponse } from 'next/server';
import { requireRoot, listAdminActions, deleteAdminActionsBefore } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  parseJsonBody,
  adminActionsLimiter,
} from '@/lib/security';
import { deleteActionLogSchema } from '@/lib/shared/schemas';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function GET(req: Request) {
  // 1. 超级管理员身份校验
  const admin = requireRoot(req);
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
  const action = url.searchParams.get('action') || undefined;

  // 5. 查询
  const actions = listAdminActions(adminId, limit, action);
  return NextResponse.json({ actions });
}

export async function DELETE(req: Request) {
  // 1. 超级管理员身份校验
  const admin = requireRoot(req);
  if (!admin.ok) return admin.response;

  // 2. Origin 白名单校验（写操作）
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

  // 4. Content-Type + JSON 解析 + 校验
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = deleteActionLogSchema.safeParse(parsed.body);
  if (!result.success) {
    return jsonError(result.error.issues[0]?.message || '请求格式不正确', 400);
  }

  const { before } = result.data;

  // 5. 批量删除
  try {
    const count = deleteAdminActionsBefore(admin.user.id, before);
    return NextResponse.json({ ok: true, count });
  } catch (err) {
    return errorResponse(err);
  }
}
