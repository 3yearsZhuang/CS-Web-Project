/**
 * @file 密码重置 API 路由 — POST /api/admin/users/[id]/reset-password
 *
 * POST: 管理员重置目标用户密码
 *
 * 安全控制：
 *   - 必须管理员（requireAdmin 实时从 DB 读取 role 与 is_active）
 *   - Origin 白名单校验 + JSON Content-Type（写操作）
 *   - 速率限制 admin-action:${ip}
 *   - 密码长度校验（6-1024，与注册一致）
 *   - 重置后强制该用户所有 session 失效（在服务层处理）
 *   - 审计日志记录邮箱但不记录密码本身
 */
import { NextResponse } from 'next/server';
import { requireAdmin, resetUserPassword } from '@/server/admin';
import {
  assertAllowedOrigin,
  getClientIp,
  jsonError,
  parseJsonBody,
  adminActionsLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

interface ResetPasswordBody {
  password: string;
}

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

  // 4. Content-Type + JSON 解析
  const parsed = await parseJsonBody<ResetPasswordBody>(req);
  if (!parsed.ok) return parsed.response;
  const { password } = parsed.body;

  if (typeof password !== 'string') {
    return jsonError('password 必须为字符串', 400);
  }

  // 5. 重置密码
  const { id } = await params;
  try {
    resetUserPassword(admin.user.id, id, password);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error) {
      if (err.name === 'NOT_FOUND') {
        return NextResponse.json({ error: err.message }, { status: 404 });
      }
      if (err.name === 'VALIDATION_ERROR') {
        return NextResponse.json({ error: err.message }, { status: 400 });
      }
    }
    console.error('[Admin] 重置密码失败:', err);
    return NextResponse.json({ error: '重置失败，请稍后再试' }, { status: 500 });
  }
}
