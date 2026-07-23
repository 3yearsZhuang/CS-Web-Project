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
import { createUser, createSession } from '@/server/auth';
import { verifyCode } from '@/server/verification-code';
import { notifyWelcome } from '@/server/notifications';
import {
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_MAX_AGE,
  EMAIL_REGEX,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  COOKIE_SECURE,
} from '@/lib/auth-constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  jsonError,
  getClientIp,
  registerRateLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function POST(req: Request) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. Content-Type + JSON 解析
  const parsed = await parseJsonBody<{
    email?: unknown;
    password?: unknown;
    verificationCode?: unknown;
  }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const verificationCode =
    typeof body.verificationCode === 'string' ? body.verificationCode.trim() : '';

  // 3. 邮箱格式校验
  if (!EMAIL_REGEX.test(email)) {
    return NextResponse.json({ error: '邮箱格式不正确' }, { status: 400 });
  }
  // 4. 密码长度校验（含上限，防 scryptSync DoS）
  if (password.length < PASSWORD_MIN_LENGTH) {
    return NextResponse.json({ error: '密码长度至少为 6 位' }, { status: 400 });
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return NextResponse.json({ error: '密码过长' }, { status: 400 });
  }

  // 5. 速率限制：按 IP（注册不依赖 email，因为 email 是新值）
  const ip = getClientIp(req);
  const rateKey = `register:${ip}`;
  if (!registerRateLimiter.check(rateKey)) {
    const retryAfter = registerRateLimiter.retryAfterSeconds(rateKey);
    return jsonError('注册请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 6. 验证码校验（6 位数字，10 分钟有效期，使用后立即失效）
  if (!/^\d{6}$/.test(verificationCode)) {
    return NextResponse.json({ error: '验证码错误或已过期' }, { status: 400 });
  }
  if (!verifyCode(email, verificationCode)) {
    return NextResponse.json({ error: '验证码错误或已过期' }, { status: 400 });
  }

  // 7. 创建用户
  let user;
  try {
    user = createUser(email, password);
  } catch (err) {
    if (err instanceof Error && err.name === 'EMAIL_EXISTS') {
      return NextResponse.json({ error: '该邮箱已被注册，请直接登录' }, { status: 409 });
    }
    console.error('[Auth] 注册失败:', err);
    return NextResponse.json({ error: '请求失败，请稍后再试' }, { status: 500 });
  }

  // 8. 创建 session
  const token = createSession(user.id);

  // 9. 发送欢迎通知（非关键路径，失败不影响注册）
  try {
    notifyWelcome(user.id);
  } catch (err) {
    console.error('[Notifications] 发送欢迎通知失败:', err);
  }

  // 10. 设置 cookie（生产环境启用 Secure）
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
