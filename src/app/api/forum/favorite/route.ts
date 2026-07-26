/**
 * @file 收藏切换 API — POST /api/forum/favorite
 *
 * 登录用户对主题切换收藏（已收藏则取消，未收藏则收藏）。
 *
 * 安全控制：
 *   - Origin 白名单校验
 *   - Content-Type 必须为 application/json
 *   - 速率限制：forumLikeLimiter（复用点赞限流器，30/min/IP）
 *   - 必须登录（session cookie）
 *   - 输入校验：topicId 必填
 *
 * 返回：{ ok: true, favorited: boolean, favoriteCount: number }
 */
import { NextResponse } from 'next/server';
import { toggleFavorite } from '@/server/forum';
import { getSession } from '@/server/auth';
import { AUTH_COOKIE_NAME } from '@/lib/shared/auth-constants';
import {
  assertAllowedOrigin,
  parseJsonBody,
  getCookieValue,
  getClientIp,
  forumLikeLimiter,
  jsonError,
  errorResponse,
} from '@/lib/security';
import { favoriteSchema } from '@/lib/shared/schemas';

export const runtime = 'nodejs';

export async function POST(req: Request) {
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
  const rateKey = `forum-favorite:${ip}`;
  if (!forumLikeLimiter.check(rateKey)) {
    const retryAfter = forumLikeLimiter.retryAfterSeconds(rateKey);
    return jsonError('操作过于频繁，请稍后再试', 429, {
      'Retry-After': String(retryAfter),
    });
  }

  // 4. 解析 body + 结构校验
  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  const result = favoriteSchema.safeParse(parsed.body);
  if (!result.success) {
    return NextResponse.json(
      { error: result.error.issues[0]?.message || '请求格式不正确' },
      { status: 400 },
    );
  }
  const { topicId } = result.data;

  // 5. 切换收藏
  try {
    const result = toggleFavorite(session.user.id, topicId);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return errorResponse(err);
  }
}
