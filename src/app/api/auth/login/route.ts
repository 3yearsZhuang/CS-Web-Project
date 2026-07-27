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
import { authenticateUser, createSession, create2FAToken } from '@/server/auth';
import { is2FAEnabled } from '@/server/totp';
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
  loginRateLimiter,
} from '@/lib/security';
import { loginSchema } from '@/lib/shared/schemas';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function POST(req: Request) {
  // 1. Origin 白名单校验（Login CSRF 防御）
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. Content-Type + JSON 解析 + 结构校验
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = loginSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json({ error: '邮箱或密码错误' }, { status: 401 });
  }
  const { email, password } = result.data;

  // 3. 速率限制：IP + 邮箱
  const ip = getClientIp(req);
  const rateKey = `${ip}:${email.toLowerCase()}`;
  if (!loginRateLimiter.check(rateKey)) {
    const retryAfter = loginRateLimiter.retryAfterSeconds(rateKey);
    return jsonError('尝试过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
      'X-RateLimit-Remaining': '0',
    });
  }

  // 4. 验证凭据（authenticateUser 已做时序均衡）
  const user = authenticateUser(email, password);
  if (!user) {
    return NextResponse.json({ error: '邮箱或密码错误' }, { status: 401 });
  }

  // 4.5. 2FA 检查 — 如果用户启用了 2FA，返回短期 token
  //       前端需携带 token + TOTP 验证码调用 /api/auth/2fa/verify 完成登录
  //       使用短期 token 避免密码二次传输
  if (is2FAEnabled(user.id)) {
    const twoFactorToken = create2FAToken(user.id);
    return NextResponse.json({ requires2FA: true, twoFactorToken });
  }

  // 5. 创建 session
  const token = createSession(user.id, ip, req.headers.get('user-agent') || undefined);

  // 6. 设置 cookie（生产环境启用 Secure）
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
