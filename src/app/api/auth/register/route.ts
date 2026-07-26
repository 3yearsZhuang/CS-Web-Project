/**
 * @file 注册 API 路由 — POST /api/auth/register
 *
 * 接收 { email, password, verificationCode }，校验验证码后创建用户与 session，设置 cookie。
 *
 * 安全控制（服务端强制）：
 *   - Content-Type 必须为 application/json
 *   - Origin / Referer 必须命中白名单
 *   - 每个 IP 每分钟最多 5 次注册（防垃圾账号注册）
 *   - 邮箱格式 + 密码长度（含上限）严格校验
 *   - 验证码校验（6 位数字，10 分钟有效期，使用后立即失效）
 *   - Cookie 在生产环境启用 Secure 标志
 */
import { NextResponse } from 'next/server';
import { createUser, createSession, verifyCode } from '@/server/auth';
import { notifyWelcome } from '@/server/notifications';
import {
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_MAX_AGE,
  COOKIE_SECURE,
} from '@/lib/shared/auth-constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  jsonError,
  getClientIp,
  registerRateLimiter,
  errorResponse,
} from '@/lib/security';
import { registerSchema } from '@/lib/shared/schemas';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function POST(req: Request) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. Content-Type + JSON 解析 + 结构校验
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = registerSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }
  const { email, password, verificationCode } = result.data;

  // 3. 速率限制：按 IP（注册不依赖 email，因为 email 是新值）
  const ip = getClientIp(req);
  const rateKey = `register:${ip}`;
  if (!registerRateLimiter.check(rateKey)) {
    const retryAfter = registerRateLimiter.retryAfterSeconds(rateKey);
    return jsonError('注册请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. 验证码校验
  if (!verifyCode(email, verificationCode)) {
    return NextResponse.json({ error: '验证码错误或已过期' }, { status: 400 });
  }

  // 5. 创建用户
  let user;
  try {
    user = createUser(email, password);
  } catch (err) {
    return errorResponse(err, {
      EMAIL_EXISTS: '该邮箱已被注册，请直接登录',
    });
  }

  // 6. 创建 session
  const token = createSession(user.id, ip, req.headers.get('user-agent') || undefined);

  // 7. 发送欢迎通知（非关键路径，失败不影响注册）
  try {
    notifyWelcome(user.id);
  } catch (err) {
    console.error('[Notifications] 发送欢迎通知失败:', err);
  }

  // 8. 设置 cookie（生产环境启用 Secure）
  const res = NextResponse.json({ user: { id: user.id, email: user.email } });
  res.cookies.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: AUTH_COOKIE_MAX_AGE,
    secure: COOKIE_SECURE,
  });
  return res;
}
