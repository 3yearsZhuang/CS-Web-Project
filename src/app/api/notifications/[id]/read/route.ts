/**
 * @file 标记单条通知已读 API 路由 — POST /api/notifications/[id]/read
 *
 * 将指定通知标记为已读。
 * 校验通知存在且属于当前用户，否则返回相应错误。
 *
 * 安全控制：
 *   - 必须登录（session cookie 校验）
 *   - 校验通知归属权，防止越权操作他人通知
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import { markAsRead } from '@/server/notifications';
import { AUTH_COOKIE_NAME } from '@/lib/auth-constants';
import { getCookieValue } from '@/lib/security';

export const runtime = 'nodejs';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const userId = session.user.id;
  const { id: notificationId } = await params;

  try {
    markAsRead(userId, notificationId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.name === 'NOT_FOUND') {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (err instanceof Error && err.name === 'NOT_OWNER') {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    console.error('[Notification] 标记已读失败:', err);
    return NextResponse.json({ error: '操作失败，请稍后再试' }, { status: 500 });
  }
}
