/**
 * @file 登录 API 路由 — POST /api/auth/login
 *
 * 接收 { email, password }，验证凭据后创建 session 并设置 cookie。
 *
 * 安全控制（服务端强制）：
 *   - Content-Type 必须为 application/json（防 text/plain CSRF）
 *   - Origin / Referer 必须命中白名单（防 Login CSRF）
 *   - 每个 IP+邮箱每分钟最多 10 次登录尝试（防暴力破解）
 *   - 密码长度上限校验（防 scryptSync DoS）
 *   - Cookie 在生产环境启用 Secure 标志
 */
import { NextResponse } from 'next/server';
import { authenticateUser, createSession } from '@/server/auth';
import {
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_MAX_AGE,
  EMAIL_REGEX,
  PASSWORD_MIN_LENGTH,
  PASSWORD_MAX_LENGTH,
  COOKIE_SECURE,
} from '@/lib/shared/auth-constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  jsonError,
  getClientIp,
  loginRateLimiter,
} from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function POST(req: Request) {
  // 1. Origin 白名单校验（Login CSRF 防御）
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. Content-Type + JSON 解析
  const parsed = await parseJsonBody<{ email?: unknown; password?: unknown }>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  // 3. 输入基本校验（不区分用户存在与否，防邮箱枚举）
  if (!email || !password) {
    return NextResponse.json({ error: '邮箱或密码错误' }, { status: 401 });
  }
  if (!EMAIL_REGEX.test(email)) {
    return NextResponse.json({ error: '邮箱或密码错误' }, { status: 401 });
  }
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    return NextResponse.json({ error: '邮箱或密码错误' }, { status: 401 });
  }

  // 4. 速率限制：IP + 邮箱
  const ip = getClientIp(req);
  const rateKey = `${ip}:${email.toLowerCase()}`;
  if (!loginRateLimiter.check(rateKey)) {
    const retryAfter = loginRateLimiter.retryAfterSeconds(rateKey);
    return jsonError('尝试过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
      'X-RateLimit-Remaining': '0',
    });
  }

  // 5. 验证凭据（authenticateUser 已做时序均衡）
  const user = authenticateUser(email, password);
  if (!user) {
    return NextResponse.json({ error: '邮箱或密码错误' }, { status: 401 });
  }

  // 6. 创建 session
  const token = createSession(user.id);

  // 7. 设置 cookie（生产环境启用 Secure）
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
