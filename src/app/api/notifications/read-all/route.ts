/**
 * @file 全部标记已读 API 路由 — POST /api/notifications/read-all
 *
 * 将当前用户的所有未读通知标记为已读。
 * 返回成功标记的数量。
 *
 * 安全控制：
 *   - 必须登录（session cookie 校验）
 *   - userId 始终从 session 获取，不接受请求参数传入
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { markAllAsRead } from '@/server/notifications';
import { AUTH_COOKIE_NAME } from '@/lib/auth-constants';
import { getCookieValue } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const userId = session.user.id;
  const count = markAllAsRead(userId);

  return NextResponse.json({ ok: true, count });
}
