/**
 * @file 禁用用户 API 路由 — POST /api/admin/users/[id]/disable
 *
 * POST: 管理员禁用目标用户 — admin / root 均可
 *
 * 替代原 DELETE /api/admin/users/[id]（普通管理员无硬删除权限，改为禁用）。
 *
 * 安全控制：
 *   - 必须管理员（requireAdmin 放行 admin / root）
 *   - Origin 白名单校验 + JSON Content-Type（写操作）
 *   - 速率限制 admin-action:${ip}
 *   - root 保护：root 账号不可被禁用（服务层抛 ROOT_PROTECTED）
 *   - 自我保护：不能禁用自己（服务层抛 SELF_DISABLE）
 *   - 最后管理员保护：不能禁用最后一个 active admin
 *   - 禁用后删除该用户所有 session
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

  // 4. 禁用
  const { id } = await params;
  try {
    const user = setUserActiveByAdmin(admin.user.id, id, false);
    return NextResponse.json({ user });
  } catch (err) {
    return errorResponse(err);
  }
}
