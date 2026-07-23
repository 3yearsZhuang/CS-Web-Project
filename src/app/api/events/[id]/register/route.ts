/**
 * @file 活动报名 API 路由 — POST / DELETE /api/events/[id]/register
 *
 * POST: 报名活动
 * DELETE: 取消报名
 *
 * 安全控制：
 *   - 必须登录（session cookie 校验）
 *   - Origin 白名单校验（防 CSRF）
 *   - Content-Type 必须为 application/json（POST）
 *   - 速率限制（authRateLimiter）
 *   - 报名成功/取消后发送站内通知
 */
import { NextResponse } from 'next/server';
import { getSession } from '@/server/auth';
import {
  registerEvent,
  cancelEventRegistration,
  getEventById,
} from '@/server/events';
import { notifyEventRegistered, notifyEventCancelled } from '@/server/notifications';
import { AUTH_COOKIE_NAME } from '@/lib/auth-constants';
import {
  parseJsonBody,
  assertAllowedOrigin,
  jsonError,
  getClientIp,
  getCookieValue,
  authRateLimiter,
} from '@/lib/security';

export const runtime = 'nodejs';

function getUserIdFromRequest(req: Request): string | null {
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) return null;
  const session = getSession(token);
  if (!session) return null;
  return session.user.id;
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const userId = getUserIdFromRequest(req);
  if (!userId) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rateKey = `event-register:${ip}`;
  if (!authRateLimiter.check(rateKey)) {
    const retryAfter = authRateLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  const parsed = await parseJsonBody<Record<string, unknown>>(req);
  if (!parsed.ok) return parsed.response;

  const { id } = await params;

  try {
    const result = registerEvent(userId, id);
    const event = getEventById(id);
    if (event) {
      notifyEventRegistered(userId, event.title);
    }
    return NextResponse.json({ ok: true, registration: result.registration });
  } catch (err) {
    if (err instanceof Error) {
      if (err.name === 'ALREADY_REGISTERED') {
        return NextResponse.json({ error: '你已经报名了该活动' }, { status: 409 });
      }
      if (err.name === 'FULL') {
        return NextResponse.json({ error: '活动报名已满' }, { status: 409 });
      }
      if (err.name === 'NOT_FOUND') {
        return NextResponse.json({ error: '活动不存在' }, { status: 404 });
      }
    }
    console.error('[Events] 报名失败:', err);
    return NextResponse.json({ error: '报名失败，请稍后再试' }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  const userId = getUserIdFromRequest(req);
  if (!userId) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  const ip = getClientIp(req);
  const rateKey = `event-cancel:${ip}`;
  if (!authRateLimiter.check(rateKey)) {
    const retryAfter = authRateLimiter.retryAfterSeconds(rateKey);
    return jsonError('请求过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  const { id } = await params;
  const event = getEventById(id);

  try {
    cancelEventRegistration(userId, id);
    if (event) {
      notifyEventCancelled(userId, event.title);
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error) {
      if (err.name === 'NOT_FOUND') {
        return NextResponse.json({ error: '报名记录不存在' }, { status: 404 });
      }
      if (err.name === 'ALREADY_CANCELLED') {
        return NextResponse.json({ error: '报名已取消' }, { status: 409 });
      }
    }
    console.error('[Events] 取消报名失败:', err);
    return NextResponse.json({ error: '取消失败，请稍后再试' }, { status: 500 });
  }
}
