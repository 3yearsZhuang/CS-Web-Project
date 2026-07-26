/**
 * @file 默认密码重置 API 路由 — POST /api/admin/users/[id]/reset-password-default
 *
 * POST: 管理员重置目标用户密码为默认密码（FZTBU_CS）— admin / root 均可
 *
 * 固定使用 DEFAULT_RESET_PASSWORD 环境变量（默认 FZTBU_CS），不接收外部密码参数。
 * 超级管理员自定义重置密码走 POST /api/admin/users/[id]/reset-password。
 *
 * 安全控制：
 *   - 必须管理员（requireAdmin 放行 admin / root）
 *   - Origin 白名单校验 + JSON Content-Type（写操作）
 *   - 速率限制 admin-action:${ip}
 *   - 重置后强制该用户所有 session 失效（在服务层处理）
 *   - 审计日志记录邮箱但不记录密码本身
 */
import { NextResponse } from 'next/server';
import { requireAdmin, resetUserPasswordDefault } from '@/server/admin';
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

  // 4. 重置为默认密码
  const { id } = await params;
  try {
    resetUserPasswordDefault(admin.user.id, id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
