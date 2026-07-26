/**
 * @file 2FA 禁用 API — POST /api/auth/2fa/disable
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { disable2FA } from '@/server/totp';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import { getCookieValue } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const session = getSession(token);
  if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { code } = body as { code?: string };

  if (!code) {
    return NextResponse.json({ error: '请输入验证码' }, { status: 400 });
  }

  const result = disable2FA(session.user.id, code);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
