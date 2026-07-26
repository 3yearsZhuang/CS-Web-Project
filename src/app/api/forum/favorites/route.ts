/**
 * @file 当前用户收藏列表 API — GET /api/forum/favorites
 *
 * 返回当前登录用户收藏的主题（分页）。
 *
 * 安全控制：
 *   - 必须登录（session cookie）
 *   - Origin 白名单校验（GET 含个人数据，仍校验来源）
 *   - 速率限制：forumLikeLimiter（复用，30/min/IP）
 */
import { NextResponse } from 'next/server';
import { listUserFavorites } from '@/server/forum';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  assertAllowedOrigin,
  getCookieValue,
  getClientIp,
  forumLikeLimiter,
  jsonError,
} from '@/lib/security';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  // 1. Origin 白名单校验
  const originErr = assertAllowedOrigin(req);
  if (originErr) return originErr;

  // 2. 登录校验
  const token = getCookieValue(req, AUTH_COOKIE_NAME);
  if (!token) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }
  const session = getSession(token);
  if (!session) {
    return NextResponse.json({ error: '未登录' }, { status: 401 });
  }

  // 3. 速率限制
  const ip = getClientIp(req);
  if (!forumLikeLimiter.check(`forum-favorites-list:${ip}`)) {
    return jsonError('操作过于频繁，请稍后再试', 429);
  }

  // 4. 解析分页参数
  const url = new URL(req.url);
  const page = url.searchParams.get('page') ? Number(url.searchParams.get('page')) : 1;
  const pageSize = url.searchParams.get('page_size')
    ? Number(url.searchParams.get('page_size'))
    : undefined;

  try {
    const result = listUserFavorites(session.user.id, page, pageSize);
    return NextResponse.json(result);
  } catch (err) {
    console.error('[Forum] 获取收藏列表失败:', err);
    return NextResponse.json({ error: '获取收藏列表失败' }, { status: 500 });
  }
}
