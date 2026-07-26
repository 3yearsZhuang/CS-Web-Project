/**
 * @file 密码重置 API 路由 — POST /api/admin/users/[id]/reset-password
 *
 * POST: 超级管理员自定义重置目标用户密码 — 仅 root
 *
 * 普通管理员重置密码走 POST /api/admin/users/[id]/reset-password-default（固定为 FZTBU_CS）。
 *
 * 安全控制：
 *   - 必须超级管理员（requireRoot 仅放行 role='root'）
 *   - 高危操作二次密码确认（requirePasswordConfirmation）
 *   - Origin 白名单校验 + JSON Content-Type（写操作）
 *   - 速率限制 admin-action:${ip}
 *   - 密码长度校验（6-1024，与注册一致）
 *   - root 账号不可被重置密码（服务层抛 ROOT_PROTECTED）
 *   - 重置后强制该用户所有 session 失效（在服务层处理）
 *   - 审计日志记录邮箱但不记录密码本身
 */
import { NextResponse } from 'next/server';
import { requireRoot, requirePasswordConfirmation, resetUserPasswordCustom } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  errorResponse,
  parseJsonBody,
  adminActionsLimiter,
} from '@/lib/security';
import { resetPasswordSchema } from '@/lib/shared/schemas';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // 1. Content-Type + JSON 解析 + 结构校验
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = resetPasswordSchema.safeParse(parsed.body);
  if (!result.success) {
    return jsonError(result.error.issues[0]?.message || '请求格式不正确', 400);
  }
  const { password, password_confirmation } = result.data;

  // 2. 高危操作二次密码确认
  const confirm = requirePasswordConfirmation(req, password_confirmation ?? '');
  if (!confirm.ok) return confirm.response;

  // 3. 超级管理员身份校验（仅 root 可自定义重置密码）
  const admin = requireRoot(req);
  if (!admin.ok) return admin.response;

  // 4. Origin 白名单校验（写操作）
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 5. 速率限制
  const ip = getClientIp(req);
  const rateKey = `admin-action:${ip}`;
  if (!adminActionsLimiter.check(rateKey)) {
    const retryAfter = adminActionsLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 5. 重置密码
  const { id } = await params;
  try {
    resetUserPasswordCustom(admin.user.id, id, password);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
