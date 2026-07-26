/**
 * @file 2FA 确认启用 + 登录验证 API — POST /api/auth/2fa/verify
 *
 * 用途 1: 设置阶段 — 验证 TOTP 码并激活 2FA
 * 用途 2: 登录阶段 — 验证 TOTP 码完成登录
 */
import { NextResponse } from 'next/server';
import { getSession, authenticateUser, createSession } from '@/server/auth';
import { confirm2FA, verify2FA, is2FAEnabled } from '@/server/totp';
import { AUTH_COOKIE_NAME, AUTH_COOKIE_MAX_AGE, COOKIE_SECURE } from '@/lib/shared/auth-constants';
import { getCookieValue, getClientIp } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const { code, mode } = body as { code?: string; mode?: 'setup' | 'login' };

  if (!code) {
    return NextResponse.json({ error: '请输入验证码' }, { status: 400 });
  }

  // 设置模式：确认启用 2FA
  if (mode === 'setup') {
    const token = getCookieValue(req, AUTH_COOKIE_NAME);
    if (!token) return NextResponse.json({ error: '未登录' }, { status: 401 });
    const session = getSession(token);
    if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });

    const result = confirm2FA(session.user.id, code);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  // 登录模式：验证 2FA 完成登录
  // 需要临时凭据（email + password 通过预验证）
  const { email, password } = body as { email?: string; password?: string };
  if (!email || !password) {
    return NextResponse.json({ error: '缺少凭据' }, { status: 400 });
  }

  const user = authenticateUser(email, password);
  if (!user) {
    return NextResponse.json({ error: '邮箱或密码错误' }, { status: 401 });
  }

  if (!is2FAEnabled(user.id)) {
    return NextResponse.json({ error: '未启用 2FA' }, { status: 400 });
  }

  if (!verify2FA(user.id, code)) {
    return NextResponse.json({ error: '验证码错误' }, { status: 401 });
  }

  const ip = getClientIp(req);
  const sessionToken = createSession(user.id, ip, req.headers.get('user-agent') || undefined);

  const res = NextResponse.json({ user: { id: user.id, email: user.email } });
  res.cookies.set(AUTH_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: AUTH_COOKIE_MAX_AGE,
    secure: COOKIE_SECURE,
  });
  return res;
}
