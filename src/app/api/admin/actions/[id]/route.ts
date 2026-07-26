/**
 * @file 审计日志单条删除 API 路由 — DELETE /api/admin/actions/[id]
 *
 * DELETE: 超级管理员删除单条审计日志 — 仅 root
 *
 * 安全控制：
 *   - 必须超级管理员（requireRoot 仅放行 role='root'）
 *   - Origin 白名单校验（写操作）
 *   - 速率限制 admin-action:${ip}
 *   - 删除操作本身也会记录一条 action='delete_log' 的审计日志（自我审计）
 */
import { NextResponse } from 'next/server';
import { requireRoot, deleteAdminAction } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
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

  // 4. 删除
  const { id } = await params;
  try {
    deleteAdminAction(admin.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
