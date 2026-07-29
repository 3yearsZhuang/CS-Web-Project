/**
 * @file 2FA 初始化设置 API — POST /api/auth/2fa/setup
 *
 * 生成 secret + QR 码 + backup codes（未启用状态）
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/modules/auth/server';
import { setup2FA, is2FAEnabled } from '@/modules/auth/server/totp';
import QRCode from 'qrcode';
import { AUTH_COOKIE_NAME } from '@/modules/auth/types/constants';
import { getCookieValue } from '@/shared/security/security';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) return NextResponse.json({ error: '未登录' }, { status: 401 });
  const session = getSession(token);
  if (!session) return NextResponse.json({ error: '未登录' }, { status: 401 });

  if (is2FAEnabled(session.user.id)) {
    return NextResponse.json({ error: '2FA 已启用，请先禁用' }, { status: 400 });
  }

  const { secret, otpauthURI, backupCodes } = setup2FA(session.user.id, session.user.email);
  const qrDataUrl = await QRCode.toDataURL(otpauthURI, { width: 240, margin: 1 });

  return NextResponse.json({
    secret,
    otpauthURI,
    qrCode: qrDataUrl,
    backupCodes,
  });
}