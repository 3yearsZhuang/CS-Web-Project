/**
 * @file 当前用户 API 路由 — GET /api/auth/me
 *
 * 从 cookie 读取 session，返回用户信息或 401。
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/auth-constants';

export async function GET(req: Request) {
  const cookieHeader = req.headers.get('cookie') || '';
  const token = cookieHeader
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${AUTH_COOKIE_NAME}=`))
    ?.split('=')[1];

  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const data = getSession(token);
  if (!data) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  return NextResponse.json({ user: { id: data.user.id, email: data.user.email } });
}
