/**
 * @file 当前用户 API 路由 — GET /api/auth/me
 *
 * 从 cookie 读取 session，返回用户信息或 401。
 * 返回完整 SafeUser（含 displayName, avatarUrl, avatarType）供前端展示。
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import { getCookieValue } from '@/lib/security';

// better-sqlite3 是原生模块，必须使用 Node.js runtime（非 Edge）
export const runtime = 'nodejs';

export async function GET(req: Request) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const data = getSession(token);
  if (!data) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  return NextResponse.json({ user: data.user });
}
