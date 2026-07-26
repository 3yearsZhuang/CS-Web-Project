/**
 * @file 积分详情 API — GET /api/tools/points
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { getUserPointsProfile } from '@/server/points';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import { getCookieValue } from '@/lib/security';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const profile = getUserPointsProfile(session.user.id);
  return NextResponse.json({ profile });
}
