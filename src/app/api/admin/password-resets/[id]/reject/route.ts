/**
 * @file 拒绝密码重置申请 API 路由 — POST /api/admin/password-resets/[id]/reject
 *
 * POST: 管理员拒绝密码重置申请
 *
 * 安全控制：
 *   - 必须管理员（requireAdmin 实时从 DB 读取 role 与 is_active）
 *   - Origin 白名单校验 + JSON Content-Type（写操作）
 *   - 速率限制 admin-action:${ip}
 *   - 审计日志记录申请邮箱与拒绝原因
 */
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/server/admin';
import { rejectResetRequest } from '@/server/auth';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  parseJsonBody,
  adminActionsLimiter,
} from '@/lib/security';
import { approveRejectResetSchema } from '@/lib/shared/schemas';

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

  // 4. Content-Type + JSON 解析（note 可选）
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = approveRejectResetSchema.safeParse(parsed.body);
  const note = result.success ? result.data.note : undefined;

  // 5. 拒绝申请
  const { id } = await params;
  try {
    rejectResetRequest(admin.user.id, id, note);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
