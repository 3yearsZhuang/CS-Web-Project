/**
 * @file 启用用户 API 路由 — POST /api/admin/users/[id]/enable
 *
 * POST: 管理员启用目标用户 — admin / root 均可
 *
 * 安全控制：
 *   - 必须管理员（requireAdmin 放行 admin / root）
 *   - Origin 白名单校验 + JSON Content-Type（写操作）
 *   - 速率限制 admin-action:${ip}
 *   - 审计日志记录状态变更
 */
import { NextResponse } from 'next/server';
import { requireAdmin, setUserActiveByAdmin } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  adminActionsLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // 1. 管理员身份校验
  const admin = requireAdmin(req);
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

  // 4. 启用
  const { id } = await params;
  try {
    const user = setUserActiveByAdmin(admin.user.id, id, true);
    return NextResponse.json({ user });
  } catch (err) {
    return errorResponse(err);
  }
}
