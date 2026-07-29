/**
 * @file 2FA 备用码重新生成 API — POST /api/auth/2fa/backup-codes
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/modules/auth/server';
import { regenerateBackupCodes, is2FAEnabled } from '@/modules/auth/server/totp';
import { AUTH_COOKIE_NAME } from '@/modules/auth/types/constants';
import { getCookieValue } from '@/shared/security/security';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const session = getSession(token);
  if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });

  if (!is2FAEnabled(session.user.id)) {
    return NextResponse.json({ error: '未启用 2FA' }, { status: 400 });
  }

  const body = await req.json().catch(() => ({}));
  const { code } = body as { code?: string };

  if (!code) {
    return NextResponse.json({ error: '请输入验证码' }, { status: 400 });
  }

  const result = regenerateBackupCodes(session.user.id, code);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ codes: result.codes });
}