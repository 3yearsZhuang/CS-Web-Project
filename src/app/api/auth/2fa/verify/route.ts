/**
 * @file 2FA 确认启用 + 登录验证 API — POST /api/auth/2fa/verify
 *
 * 用途 1: 设置阶段 — 验证 TOTP 码并激活 2FA
 * 用途 2: 登录阶段 — 验证 TOTP 码完成登录
 */
import { NextResponse } from 'next/server';
import { getSession, createSession, verify2FAToken } from '@/modules/auth/server';
import { confirm2FA, verify2FA, is2FAEnabled } from '@/modules/auth/server/totp';
import { AUTH_COOKIE_NAME, AUTH_COOKIE_MAX_AGE, COOKIE_SECURE } from '@/modules/auth/types/constants';
import { getCookieValue, getClientIp, assertAllowedOrigin, twoFactorLimiter, jsonError } from '@/shared/security/security';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { code, mode } = body as { code?: string; mode?: 'setup' | 'login' };

  if (!code) {
    return NextResponse.json({ error: '请输入验证码' }, { status: 400 });
  }

  // CSRF 防御：setup 与 login 两种模式均需校验 Origin（POST /api/auth/* 统一契约）
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  if (mode === 'setup') {
    const token = getCookieValue(req, AUTH_COOKIE_NAME);
    if (!token) return NextResponse.json({ error: '未登录' }, { status: 401 });
    const session = getSession(token);
    if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });

    // 限流：setup 模式验证 TOTP 激活 2FA，需与 login 模式一致防暴力破解
    const ip = getClientIp(req);
    const rateKey = `${ip}:${session.user.id}`;
    if (!twoFactorLimiter.check(rateKey)) {
      const retryAfter = twoFactorLimiter.retryAfterSeconds(rateKey);
      return jsonError('验证尝试过于频繁，请稍后再试', 429, {
        'Retry-After': String(retryAfter),
        'X-RateLimit-Remaining': '0',
      });
    }

    const result = confirm2FA(session.user.id, code);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  const { twoFactorToken } = body as { twoFactorToken?: string };
  if (!twoFactorToken) {
    return NextResponse.json({ error: '缺少认证 token' }, { status: 400 });
  }

  const userId = verify2FAToken(twoFactorToken);
  if (!userId) {
    return NextResponse.json({ error: '认证 token 无效或已过期，请重新登录' }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rateKey = `${ip}:${userId}`;
  if (!twoFactorLimiter.check(rateKey)) {
    const retryAfter = twoFactorLimiter.retryAfterSeconds(rateKey);
    return jsonError('验证尝试过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
      'X-RateLimit-Remaining': '0',
    });
  }

  if (!is2FAEnabled(userId)) {
    return NextResponse.json({ error: '未启用 2FA' }, { status: 400 });
  }

  if (!verify2FA(userId, code)) {
    return NextResponse.json({ error: '验证码错误' }, { status: 401 });
  }

  const sessionToken = createSession(userId, ip, req.headers.get('user-agent') || undefined);

  const res = NextResponse.json({ user: { id: userId } });
  res.cookies.set(AUTH_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: AUTH_COOKIE_MAX_AGE,
    secure: COOKIE_SECURE,
  });
  return res;
}